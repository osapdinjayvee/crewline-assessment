import express from "express";
import cors from "cors";

import productRoutes from "./routes/productRoutes.js";
import orderRoutes from "./routes/orderRoutes.js";
import webhookRoutes from "./routes/webhookRoutes.js";

const app = express();

app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173",
  })
);

app.get("/api/health", (_req, res) => {
  res.json({
    success: true,
    message: "CrewLine API is running",
  });
});

// Webhook must receive the raw body before JSON parsing.
app.use("/api/webhooks", webhookRoutes);

// Normal API requests can use JSON parsing.
app.use(express.json());

app.use("/api/products", productRoutes);
app.use("/api/orders", orderRoutes);

export default app;
