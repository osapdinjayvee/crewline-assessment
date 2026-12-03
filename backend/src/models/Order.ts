import mongoose, { Schema, Document } from "mongoose";

export type OrderStatus =
  | "pending"
  | "received"
  | "confirmed"
  | "picked"
  | "dispatched"
  | "delivered"
  | "cancelled"
  | "failed";

export interface IOrderItem {
  sku: string;
  name: string;
  qty: number;
}

export interface IOrder extends Document {
  idempotencyKey: string;
  items: IOrderItem[];
  status: OrderStatus;
  supplierOrderId?: string;
  attempts: number;
  failureReason?: string;
}

const orderSchema = new Schema<IOrder>(
  {
    idempotencyKey: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    items: [
      {
        sku: { type: String, required: true },
        name: { type: String, required: true },
        qty: { type: Number, required: true, min: 1 },
      },
    ],
    status: {
      type: String,
      enum: [
        "pending",
        "received",
        "confirmed",
        "picked",
        "dispatched",
        "delivered",
        "cancelled",
        "failed",
      ],
      default: "pending",
    },
    supplierOrderId: { type: String },
    attempts: { type: Number, default: 0 },
    failureReason: { type: String },
  },
  { timestamps: true }
);

export default mongoose.model<IOrder>("Order", orderSchema);
