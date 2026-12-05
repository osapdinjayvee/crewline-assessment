import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { importCatalogue } from "../src/services/catalogueService.js";

const storedProducts = new Map<string, Record<string, unknown>>();

vi.mock("../src/models/Product.js", () => ({
  default: {
    updateOne: vi.fn(
      async (
        filter: { sku: string },
        update: { $set: Record<string, unknown> }
      ) => {
        const existed = storedProducts.has(filter.sku);
        storedProducts.set(filter.sku, { ...update.$set });
        return { upsertedCount: existed ? 0 : 1 };
      }
    ),
  },
}));

const catalogueXlsxPath = path.resolve(__dirname, "../supplier_catalogue.xlsx");

describe("Supplier catalogue XLSX import", () => {
  beforeEach(() => {
    storedProducts.clear();
    vi.clearAllMocks();
  });

  it("imports supplier_catalogue.xlsx, reports skipped rows, and prevents duplicates on reimport", async () => {
    const first = await importCatalogue(catalogueXlsxPath);

    expect(first).toMatchObject({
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

    expect(storedProducts.size).toBe(9);
    expect(storedProducts.get("BLS-1002")).toMatchObject({
      name: "A4 Copy Paper 80gsm Carton (new pack)",
      price: 33.9,
      stock: 120,
    });
    expect(storedProducts.get("BLS-1003")).toMatchObject({ stock: 0 });
    expect(storedProducts.has("BLS-1004")).toBe(true);
    expect(storedProducts.get("BLS-1007")).toMatchObject({
      price: 1249,
      stock: 3,
    });
    expect(storedProducts.has("BLS-1009")).toBe(true);

    const second = await importCatalogue(catalogueXlsxPath);

    expect(second).toMatchObject({
      created: 0,
      updated: 10,
      skipped: 4,
    });
    expect(storedProducts.size).toBe(9);
  });

  it("detects XLSX format from originalName when multer stores an extensionless temp file", async () => {
    const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "crewline-xlsx-"));
    const tempFilePath = path.join(tempDir, "upload-temp-file");

    try {
      await fs.copyFile(catalogueXlsxPath, tempFilePath);

      const report = await importCatalogue(
        tempFilePath,
        "supplier_catalogue.xlsx"
      );

      expect(report).toMatchObject({
        created: 9,
        updated: 1,
        skipped: 4,
      });
      expect(storedProducts.size).toBe(9);
    } finally {
      await fs.rm(tempDir, { recursive: true, force: true });
    }
  });
});
