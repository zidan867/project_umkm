
import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import connection from "../config/database.ts";
import { JWT_SECRET } from "../config/config.ts";

export async function verifyToken(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const authHeader = req.headers.authorization;

  const token = authHeader?.startsWith("Bearer ")
    ? authHeader.slice(7)
    : undefined;

  if (!token) {
    return res.status(401).json({
      message: "Token tidak ditemukan",
    });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);

    if (
      typeof decoded === "string" ||
      typeof decoded.id !== "number"
    ) {
      return res.status(401).json({
        message: "Token tidak valid",
      });
    }

    const [rows]: any = await connection.query(
      `SELECT id, name, email, role
       FROM users
       WHERE id = ?`,
      [decoded.id],
    );

    if (rows.length === 0) {
      return res.status(401).json({
        message: "Akun tidak ditemukan",
      });
    }

    if (!["admin", "user"].includes(rows[0].role)) {
      return res.status(403).json({
        message: "Role akun tidak valid",
      });
    }

    res.locals.user = rows[0];

    return next();
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      return res.status(401).json({
        message: "Token tidak valid atau sudah expired",
      });
    }

    console.error(error);

    return res.status(500).json({
      message: "Terjadi kesalahan pada server",
    });
  }
}
