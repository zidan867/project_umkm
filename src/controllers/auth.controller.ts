import type { Request, Response } from "express";
import jwt from "jsonwebtoken";
import connection from "../config/database.ts";
import { JWT_SECRET } from "../config/config.ts";
import { loginSchema, registerSchema } from "../schema/schema.ts";

export async function register(req: Request, res: Response) {
  try {
    const result = registerSchema.safeParse(req.body ?? {});

    if (!result.success) {
      return res.status(400).json({
        message: "Data tidak valid",
        errors: result.error.flatten().fieldErrors,
      });
    }

    const { name, email, password } = result.data;

    const [existing]: any = await connection.query(
      "SELECT id FROM users WHERE email = ?",
      [email],
    );

    if (existing.length > 0) {
      return res.status(409).json({
        message: "Email sudah terdaftar",
      });
    }

    await connection.query(
      `INSERT INTO users (name, email, password, role)
       VALUES (?, ?, ?, 'user')`,
      [name, email, password],
    );

    return res.status(201).json({
      message: "Registrasi berhasil",
      data: {
        name,
        email,
        role: "user",
      },
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      message: "Terjadi kesalahan pada server",
    });
  }
}

export async function login(req: Request, res: Response) {
  try {
    const result = loginSchema.safeParse(req.body);

    if (!result.success) {
      return res.status(400).json({
        message: "Data tidak valid",
        errors: result.error.flatten().fieldErrors,
      });
    }

    const { email, password } = result.data;

    const [users]: any = await connection.query(
      `SELECT id, name, email, role
       FROM users
       WHERE email = ? AND password = ?`,
      [email, password],
    );

    if (users.length === 0) {
      return res.status(401).json({
        message: "Email atau password salah",
      });
    }

    const user = users[0];

    const token = jwt.sign({ id: user.id }, JWT_SECRET, { expiresIn: "1d" });

    return res.status(200).json({
      message: "Login berhasil",
      token,
      data: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      message: "Terjadi kesalahan pada server",
    });
  }
}
