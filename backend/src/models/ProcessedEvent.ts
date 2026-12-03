import mongoose, { Schema, Document } from "mongoose";

export interface IProcessedEvent extends Document {
  eventId: string;
  type: string;
  orderId: string;
  status: string;
}

const processedEventSchema = new Schema<IProcessedEvent>(
  {
    eventId: {
      type: String,
      required: true,
      unique: true,
    },
    type: { type: String, required: true },
    orderId: { type: String, required: true },
    status: { type: String, required: true },
  },
  { timestamps: true }
);

export default mongoose.model<IProcessedEvent>(
  "ProcessedEvent",
  processedEventSchema
);
