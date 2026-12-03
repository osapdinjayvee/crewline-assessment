import { Router } from "express";
import {
  submitOrder,
  getOrders,
} from "../controllers/orderController.js";

const router = Router();

router.post("/", submitOrder);
router.get("/", getOrders);

export default router;
