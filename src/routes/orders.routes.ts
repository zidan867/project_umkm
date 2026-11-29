import { Router } from "express";
import {
  checkout,
  getAllOrders,
  getMyOrders,
  getOrderById,
  updateOrderStatus,
} from "../controllers/orders.controller.ts";
import { authorizeRole } from "../middlewares/midlewareauthorizer.ts";
import { verifyToken } from "../middlewares/midlewarejwt.ts";

const router = Router();

router.post("/orders/checkout", verifyToken, authorizeRole("user"), checkout);
router.get("/orders", verifyToken, authorizeRole("admin"), getAllOrders);
router.get("/orders/my-orders", verifyToken, authorizeRole("user"), getMyOrders);
router.put("/orders/:id/status",verifyToken,authorizeRole("admin"),updateOrderStatus,);
router.get("/orders/:id", verifyToken, getOrderById);

export default router;
