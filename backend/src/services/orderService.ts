import Product from "../models/Product.js";
import Order, { type IOrder } from "../models/Order.js";
import { placeSupplierOrder } from "./mockSupplierService.js";

interface CreateOrderInput {
  sku: string;
  qty: number;
}

function replayOrder(order: IOrder, sku: string, qty: number) {
  const originalItem = order.items[0];

  if (originalItem?.sku !== sku || originalItem.qty !== qty) {
    throw new Error("Idempotency key was already used with a different request.");
  }

  return { order, alreadyProcessed: true };
}

export async function createOrder(
  input: CreateOrderInput,
  idempotencyKey: string
) {
  const sku = input.sku.trim().toUpperCase();

  // Check whether this request was already processed.
  const existingOrder = await Order.findOne({ idempotencyKey });

  if (existingOrder) {
    return replayOrder(existingOrder, sku, input.qty);
  }

  // Find the product in our imported catalogue.
  const product = await Product.findOne({ sku });

  if (!product) {
    throw new Error(`Product ${sku} was not found`);
  }

  if (product.stock < input.qty) {
    throw new Error(
      `Insufficient stock. Available: ${product.stock}`
    );
  }

  // Create the order before attempting the supplier request.
  let order;

  try {
    order = await Order.create({
      idempotencyKey,
      items: [
        {
          sku: product.sku,
          name: product.name,
          qty: input.qty,
        },
      ],
      status: "pending",
      attempts: 0,
    });
  } catch (error: any) {
    if (error.code === 11000) {
      const duplicate = await Order.findOne({ idempotencyKey });

      if (duplicate) {
        return replayOrder(duplicate, sku, input.qty);
      }
    }

    throw error;
  }

  // Try the supplier up to 3 times.
  for (let attempt = 1; attempt <= 3; attempt++) {
    order.attempts = attempt;
    await order.save();

    const result = await placeSupplierOrder();

    if (result.success) {
      order.status = "received";
      order.supplierOrderId = result.supplierOrderId;
      order.failureReason = undefined;

      await order.save();

      return {
        order,
        alreadyProcessed: false,
      };
    }

    order.failureReason = result.message;
  }

  // All attempts failed.
  order.status = "failed";
  await order.save();

  return {
    order,
    alreadyProcessed: false,
  };
}
