import { createHmac, randomUUID } from "node:crypto";
import path from "node:path";
import mongoose from "mongoose";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import app from "../src/app.js";
import Order from "../src/models/Order.js";
import ProcessedEvent from "../src/models/ProcessedEvent.js";
import Product from "../src/models/Product.js";
import { placeSupplierOrder } from "../src/services/mockSupplierService.js";

vi.mock("../src/services/mockSupplierService.js", () => ({
  placeSupplierOrder: vi.fn().mockResolvedValue({ success: true, supplierOrderId: "SUP-TEST" }),
}));

const uri = process.env.TEST_MONGODB_URI;
const secret = "integration-test-secret";

describe.skipIf(!uri)("Assessment API with MongoDB", () => {
  beforeAll(async () => {
    vi.stubEnv("WEBHOOK_SECRET", secret);
    await mongoose.connect(uri!, { dbName: `crewline_test_${randomUUID()}` });
    await Promise.all([Product.init(), Order.init(), ProcessedEvent.init()]);
  });

  afterAll(async () => {
    try {
      if (mongoose.connection.readyState === 1) await mongoose.connection.dropDatabase();
    } finally {
      await mongoose.disconnect();
      vi.unstubAllEnvs();
    }
  });

  it("reports skipped CSV rows and updates existing SKUs on reimport", async () => {
    const csv = Buffer.from([
      "supplier_sku,name,category,brand,uom,price_ex_gst,stock",
      "CSV-001,Copy Paper,Paper,BrightLeaf,ream,6.90,500",
      "CSV-002,Copy Paper,Paper,BrightLeaf,ream,invalid,500",
    ].join("\n"));
    const upload = () => request(app).post("/api/products/import").attach("file", csv, "catalogue.csv");

    const first = await upload().expect(200);
    expect(first.body.report).toMatchObject({
      created: 1,
      updated: 0,
      skipped: 1,
      errors: [{ row: 3, sku: "CSV-002", reason: "Invalid price" }],
    });
    const second = await upload().expect(200);
    expect(second.body.report).toMatchObject({ created: 0, updated: 1, skipped: 1 });
    expect(await Product.countDocuments({ sku: { $in: ["CSV-001", "CSV-002"] } })).toBe(1);
  });

  it("imports supplier_catalogue.xlsx, reports skipped rows, and updates without duplicates on reimport", async () => {
    const xlsxPath = path.resolve(__dirname, "../supplier_catalogue.xlsx");
    const upload = () => request(app).post("/api/products/import").attach("file", xlsxPath);

    const first = await upload().expect(200);
    expect(first.body.report).toMatchObject({
      created: 9,
      updated: 1,
      skipped: 4,
      errors: [
        { row: 7, sku: "BLS-1006", reason: "Invalid price" },
        { row: 9, sku: null, reason: "Missing SKU" },
        { row: 11, sku: "BLS-1008", reason: "Invalid stock" },
        { row: 13, sku: "BLS-1010", reason: "Missing stock" },
      ],
    });

    const second = await upload().expect(200);
    expect(second.body.report).toMatchObject({ created: 0, updated: 10, skipped: 4 });
    expect(await Product.countDocuments({ sku: /^BLS-10(0[1-9]|1[0-2])$/ })).toBe(9);
  });

  it("replays the original order and rejects a different quantity with the same key", async () => {
    await Product.create({ sku: "ORDER-001", name: "Copy Paper", category: "Paper", brand: "BrightLeaf", unit: "ream", price: 6.9, stock: 500 });
    const submit = (qty: number) => request(app).post("/api/orders")
      .set("Idempotency-Key", "assessment-test-order").send({ sku: "ORDER-001", qty });

    const initial = await submit(2).expect(201);
    const replay = await submit(2).expect(201);
    const conflict = await submit(3).expect(409);

    expect(initial.body.alreadyProcessed).toBe(false);
    expect(replay.body).toMatchObject({ alreadyProcessed: true, data: { _id: initial.body.data._id } });
    expect(conflict.body.message).toContain("different request");
    expect(await Order.countDocuments({ idempotencyKey: "assessment-test-order" })).toBe(1);
    expect(placeSupplierOrder).toHaveBeenCalledTimes(1);
  });

  it("acknowledges a repeated signed webhook without applying a second status update", async () => {
    const order = await Order.create({
      idempotencyKey: "webhook-test-order", supplierOrderId: "SUP-WEBHOOK", status: "received",
    });
    const send = (status: string) => {
      const body = JSON.stringify({ event_id: "evt-001", type: "order.status_changed", order_id: "SUP-WEBHOOK", status });
      const signature = createHmac("sha256", secret).update(body).digest("hex");
      return request(app).post("/api/webhooks/supplier").type("json")
        .set("X-Brightline-Signature", signature).send(body);
    };

    await send("dispatched").expect(200);
    const replay = await send("delivered").expect(200);

    expect(replay.body.message).toBe("Duplicate event ignored.");
    expect((await Order.findById(order.id))?.status).toBe("dispatched");
    expect(await ProcessedEvent.countDocuments({ eventId: "evt-001" })).toBe(1);
  });
});
