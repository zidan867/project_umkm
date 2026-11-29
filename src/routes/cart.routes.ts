import type { Request, Response } from "express";
import { Router } from "express";
import { verifyToken } from "../middlewares/midlewarejwt.ts";

const router = Router();

function notImplemented(_req: Request, res: Response) {
  return res.status(501).json({
    message: "Fitur keranjang belum diimplementasikan",
  });
}

router.get("/cart", verifyToken, notImplemented);
router.post("/cart", verifyToken, notImplemented);
router.put("/cart/:id", verifyToken, notImplemented);
router.delete("/cart/:id", verifyToken, notImplemented);
router.delete("/cart", verifyToken, notImplemented);

export default router;
