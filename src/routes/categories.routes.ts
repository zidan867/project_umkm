import type { Request, Response } from "express";
import { Router } from "express";

const router = Router();

function notImplemented(_req: Request, res: Response) {
  return res.status(501).json({
    message: "Fitur kategori belum diimplementasikan",
  });
}

router.get("/categories", notImplemented);

export default router;
