import mongoose from "mongoose";
import Order from "../models/Order.js";
import ProcessedEvent from "../models/ProcessedEvent.js";
import Product from "../models/Product.js";

export async function connectDatabase(): Promise<void> {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    throw new Error("MONGODB_URI is not configured");
  }

  await mongoose.connect(uri);
  await Promise.all([Order.init(), ProcessedEvent.init(), Product.init()]);

  console.log("MongoDB connected successfully");
}
