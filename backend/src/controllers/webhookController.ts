import { Request, Response } from "express";

import Order from "../models/Order.js";
import ProcessedEvent from "../models/ProcessedEvent.js";
import { verifyWebhookSignature } from "../utils/webhookSignature.js";

const SUPPLIER_STATUSES = [
  "received",
  "confirmed",
  "picked",
  "dispatched",
  "delivered",
  "cancelled",
] as const;

interface SupplierWebhook {
  event_id: string;
  type: string;
  order_id: string;
  status: string;
  timestamp: string;
}

export async function receiveSupplierWebhook(req: Request, res: Response) {
  if (!Buffer.isBuffer(req.body)) {
    return res.status(400).json({
      success: false,
      message: "Expected a raw JSON request body.",
    });
  }

  const signature = req.header("X-Brightline-Signature");
  const secret = process.env.WEBHOOK_SECRET;

  if (
    !signature ||
    !secret ||
    !verifyWebhookSignature(req.body, signature, secret)
  ) {
    return res.status(401).json({
      success: false,
      message: "Invalid webhook signature.",
    });
  }

  let event: Partial<SupplierWebhook> | null;

  try {
    event = JSON.parse(req.body.toString("utf8"));
  } catch {
    return res.status(400).json({
      success: false,
      message: "Invalid JSON payload.",
    });
  }

  const status = SUPPLIER_STATUSES.find((value) => value === event?.status);

  if (
    !event ||
    typeof event.event_id !== "string" ||
    !event.event_id ||
    event.type !== "order.status_changed" ||
    typeof event.order_id !== "string" ||
    !event.order_id ||
    !status
  ) {
    return res.status(400).json({
      success: false,
      message: "Invalid or unsupported webhook event.",
    });
  }

  try {
    // Find the local order using the supplier's order ID.
    const order = await Order.findOne({
      supplierOrderId: event.order_id,
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Matching order was not found.",
      });
    }

    // Save the event ID. The unique index prevents duplicate processing.
    try {
      await ProcessedEvent.create({
        eventId: event.event_id,
        type: event.type,
        orderId: event.order_id,
        status,
      });
    } catch (error: any) {
      if (error.code === 11000) {
        return res.status(200).json({
          success: true,
          message: "Duplicate event ignored.",
        });
      }

      throw error;
    }

    order.status = status;
    await order.save();

    return res.status(200).json({
      success: true,
      message: "Webhook processed successfully.",
      data: {
        eventId: event.event_id,
        orderId: event.order_id,
        status: order.status,
      },
    });
  } catch (error) {
    console.error("Webhook processing failed:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to process webhook.",
    });
  }
}
