import { Router, raw } from "express";
import { receiveSupplierWebhook } from "../controllers/webhookController.js";

const router = Router();

// Preserve the exact request bytes for HMAC verification.
router.post(
  "/supplier",
  raw({ type: "application/json" }),
  receiveSupplierWebhook
);

export default router;
