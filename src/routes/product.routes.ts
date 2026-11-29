import { Router } from "express";
import {
  createProduct,
  deleteProduct,
  getProducts,
  updateProduct,
} from "../controllers/product.controller.ts";
import { authorizeRole } from "../middlewares/midlewareauthorizer.ts";
import { verifyToken } from "../middlewares/midlewarejwt.ts";
import { uploadFile } from "../config/config.ts";

const router = Router();

router.post("/products",verifyToken,authorizeRole("admin"),uploadFile,createProduct,
);
router.get("/products", verifyToken, getProducts);
router.put(
  "/products/:id",
  verifyToken,
  authorizeRole("admin"),
  uploadFile,
  updateProduct,
);
router.delete(
  "/products/:id",
  verifyToken,
  authorizeRole("admin"),
  deleteProduct,
);
export default router;
