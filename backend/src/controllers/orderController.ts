import { Request, Response } from "express";
import { createOrder } from "../services/orderService.js";
import Order from "../models/Order.js";

export async function submitOrder(req: Request, res: Response) {
  const idempotencyKey = req.header("Idempotency-Key");

  if (!idempotencyKey) {
    return res.status(400).json({
      success: false,
      message: "Idempotency-Key header is required.",
    });
  }

  const { sku, qty } = req.body ?? {};

  if (
    typeof sku !== "string" ||
    !sku.trim() ||
    !Number.isInteger(qty) ||
    qty <= 0
  ) {
    return res.status(400).json({
      success: false,
      message: "Provide a valid SKU and a positive integer quantity.",
    });
  }

  try {
    const result = await createOrder({ sku, qty }, idempotencyKey);

    return res.status(result.order.status === "failed" ? 502 : 201).json({
      success: true,
      alreadyProcessed: result.alreadyProcessed,
      data: result.order,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unable to create order";

    if (message.includes("was not found")) {
      return res.status(404).json({
        success: false,
        message,
      });
    }

    if (
      message.includes("Insufficient stock") ||
      message.includes("Idempotency key was already used")
    ) {
      return res.status(409).json({
        success: false,
        message,
      });
    }

    console.error("Order creation failed:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to create order.",
    });
  }
}

export async function getOrders(_req: Request, res: Response) {
  try {
    const orders = await Order.find().sort({ createdAt: -1 });

    return res.json({
      success: true,
      data: orders,
    });
  } catch (error) {
    console.error("Failed to retrieve orders:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve orders.",
    });
  }
}
