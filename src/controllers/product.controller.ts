import type { Request, Response } from "express";
import { type UploadApiResponse } from "cloudinary";
import connection from "../config/database.ts";
import { cloudinary } from "../config/config.ts";
import { productSchema } from "../schema/schema.ts";

export async function createProduct(req: Request, res: Response) {
  try {
    const rawBody = {
      name: req.body.name,
      description: req.body.description,
      price: Number(req.body.price),
    };

    const result = productSchema.safeParse(rawBody);

    if (!result.success) {
      return res.status(400).json({
        message: "Data tidak valid",
        errors: result.error.flatten().fieldErrors,
      });
    }

    const { name, description, price } = result.data;

    const rawCategoryId = req.body.id_kategori;
    const id_kategori =
      rawCategoryId === undefined || rawCategoryId === null || rawCategoryId === ""
        ? null
        : Number(rawCategoryId);
    const stok =
      req.body.stok === undefined || req.body.stok === ""
        ? 0
        : Number(req.body.stok);

    if (
      (id_kategori !== null &&
        (!Number.isInteger(id_kategori) || id_kategori <= 0)) ||
      !Number.isInteger(stok) ||
      stok < 0
    ) {
      return res.status(400).json({
        message: "Kategori atau stok tidak valid",
      });
    }

    const file = (req as Request & { file?: { buffer?: Buffer } }).file;
    if (!file?.buffer) {
      return res.status(400).json({
        message: "Gambar produk wajib diunggah",
      });
    }

    const image: UploadApiResponse = await new Promise<UploadApiResponse>(
      (resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          { folder: "products", resource_type: "image" },
          (error, result) => {
            if (error || !result) {
              reject(
                error ??
                  new Error("Cloudinary tidak mengembalikan hasil upload"),
              );
            } else {
              resolve(result);
            }
          },
        );
        stream.end(file.buffer);
      },
    );

    const [insertResult]: any = await connection.query(
      `INSERT INTO products (id_kategori, name, description, price, image, stok)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [id_kategori, name, description, price, image.secure_url, stok],
    );

    return res.status(201).json({
      message: "Produk berhasil ditambahkan",
      data: {
        id: insertResult.insertId,
        id_kategori,
        name,
        description,
        price,
        image: image.secure_url,
        stok,
      },
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Terjadi kesalahan pada server" });
  }
}

export async function getProducts(req: Request, res: Response) {
  try {
    const [products]: any = await connection.query(
      `SELECT id, id_kategori, name, description, price, image, stok, created_at, updated_at
       FROM products`,
    );

    return res.status(200).json({
      message: "Berhasil mengambil seluruh data products",
      data: products,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      message: "Terjadi kesalahan pada server",
    });
  }
}

export async function updateProduct(req: Request, res: Response) {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        message: "ID menu tidak valid",
      });
    }

    const payload = {
      name: req.body.name,
      description: req.body.description,
      price: Number(req.body.price),
    };

    const resultParse = productSchema.safeParse(payload);

    if (!resultParse.success) {
      return res.status(400).json({
        message: "Data menu tidak valid",
        errors: resultParse.error.flatten().fieldErrors,
      });
    }

    const { name, description, price } = resultParse.data;
    const [existingMenus]: any = await connection.query(
      "SELECT id, id_kategori, image, stok FROM products WHERE id = ?",
      [id],
    );

    if (existingMenus.length === 0) {
      return res.status(404).json({
        message: "Menu tidak ditemukan",
      });
    }

    const id_kategori =
      req.body.id_kategori === undefined
        ? existingMenus[0].id_kategori
        : req.body.id_kategori === null || req.body.id_kategori === ""
          ? null
          : Number(req.body.id_kategori);
    const stok = Number(
      req.body.stok === undefined || req.body.stok === ""
        ? existingMenus[0].stok
        : req.body.stok,
    );

    let image = existingMenus[0].image;
    const file = req.file;

    if (file) {
      image = await new Promise<UploadApiResponse>((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          { folder: "menus", resource_type: "image" },
          (error, result) => {
            if (error || !result) {
              reject(
                error ??
                  new Error("Cloudinary tidak mengembalikan hasil upload"),
              );
            } else {
              resolve(result);
            }
          },
        );
        stream.end(file.buffer);
      }).then(({ secure_url }) => secure_url);
    }

    await connection.query(
      "UPDATE products SET id_kategori = ?, name = ?, description = ?, price = ?, image = ?, stok = ? WHERE id = ?",
      [id_kategori, name, description, price, image, stok, id],
    );

    return res.status(200).json({
      message: "Menu berhasil diperbarui",
      data: {
        id,
        id_kategori,
        name,
        description,
        price,
        image,
        stok,
      },
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      message: "Terjadi kesalahan pada server",
    });
  }
}

export async function deleteProduct(req: Request, res: Response) {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        message: "ID menu tidak valid",
      });
    }

    const [result]: any = await connection.query(
      "DELETE FROM products WHERE id = ?",
      [id],
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        message: "Menu tidak ditemukan",
      });
    }

    return res.status(200).json({
      message: "Menu berhasil dihapus",
      deletedId: id,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      message: "Terjadi kesalahan pada server",
    });
  }
}
