import type { Request, Response } from "express";
import connection from "../config/database.ts";

function isPositiveInteger(value: string | string[] | undefined) {
  if (typeof value !== "string" || !value) return false;
  const id = Number(value);
  return Number.isInteger(id) && id > 0;
}

export async function updateOrderStatus(req: Request, res: Response) {
  try {
    if (!isPositiveInteger(req.params.id)) {
      return res.status(400).json({
        message: "ID pesanan tidak valid",
      });
    }

    const allowedStatuses = [
      "menunggu",
      "diproses",
      "siap_diambil",
      "selesai",
      "dibatalkan",
    ];
    const { status } = req.body ?? {};

    if (typeof status !== "string" || !allowedStatuses.includes(status)) {
      return res.status(400).json({
        message: "Status pesanan tidak valid",
        allowedStatuses,
      });
    }

    const [result]: any = await connection.query(
      "UPDATE pesanan SET status = ? WHERE id = ?",
      [status, Number(req.params.id)],
    );

    if (result.affectedRows === 0) {
      const [orders]: any = await connection.query(
        "SELECT id FROM pesanan WHERE id = ?",
        [Number(req.params.id)],
      );

      if (orders.length === 0) {
        return res.status(404).json({
          message: "Pesanan tidak ditemukan",
        });
      }
    }

    return res.status(200).json({
      message: "Status pesanan berhasil diperbarui",
      data: {
        id: Number(req.params.id),
        status,
      },
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      message: "Terjadi kesalahan pada server",
    });
  }
}

export async function checkout(req: Request, res: Response) {
  const items = Array.isArray(req.body?.items) ? req.body.items : [];
  const jenisPengambilan =
    req.body?.jenis_pengambilan ?? req.body?.jenisPengambilan;

  if (!["ambil_di_toko", "antar_ke_rumah"].includes(jenisPengambilan)) {
    return res.status(400).json({
      message: "jenis_pengambilan harus ambil_di_toko atau antar_ke_rumah",
    });
  }

  if (items.length === 0) {
    return res.status(400).json({
      message: "Item pesanan wajib diisi",
    });
  }

  const normalizedItems = new Map<number, number>();

  for (const item of items) {
    const idProduct = Number(item?.id_product);
    const quantity = Number(item?.jumlah);

    if (
      !Number.isInteger(idProduct) ||
      idProduct <= 0 ||
      !Number.isInteger(quantity) ||
      quantity <= 0
    ) {
      return res.status(400).json({
        message: "id_product dan jumlah harus berupa angka positif",
      });
    }

    normalizedItems.set(
      idProduct,
      (normalizedItems.get(idProduct) ?? 0) + quantity,
    );
  }

  const db = await connection.getConnection();

  try {
    await db.beginTransaction();

    const orderItems: Array<{
      idProduct: number;
      quantity: number;
      price: number;
      subtotal: number;
      name: string;
    }> = [];
    let total = 0;

    for (const [idProduct, quantity] of normalizedItems) {
      const [products]: any = await db.query(
        "SELECT id, name, price, stok FROM products WHERE id = ? FOR UPDATE",
        [idProduct],
      );

      if (products.length === 0) {
        await db.rollback();
        return res.status(404).json({
          message: `Produk dengan ID ${idProduct} tidak ditemukan`,
        });
      }

      const product = products[0];
      const stock = Number(product.stok ?? 0);

      if (stock < quantity) {
        await db.rollback();
        return res.status(400).json({
          message: `Stok produk ${product.name} tidak mencukupi`,
        });
      }

      const price = Number(product.price);
      const subtotal = price * quantity;
      total += subtotal;
      orderItems.push({
        idProduct,
        quantity,
        price,
        subtotal,
        name: product.name,
      });
    }

    const [orderResult]: any = await db.query(
      `INSERT INTO pesanan
       (id_user, total_harga, jenis_pengambilan, status)
       VALUES (?, ?, ?, 'menunggu')`,
      [res.locals.user.id, total, jenisPengambilan],
    );
    const orderId = orderResult.insertId;

    for (const item of orderItems) {
      await db.query(
        `INSERT INTO detail_pesanan
         (id_pesanan, id_product, jumlah, harga, subtotal)
         VALUES (?, ?, ?, ?, ?)`,
        [orderId, item.idProduct, item.quantity, item.price, item.subtotal],
      );

      await db.query("UPDATE products SET stok = stok - ? WHERE id = ?", [
        item.quantity,
        item.idProduct,
      ]);
    }

    await db.commit();

    return res.status(201).json({
      message: "Checkout berhasil",
      data: {
        id: orderId,
        id_user: res.locals.user.id,
        total_harga: total,
        jenis_pengambilan: jenisPengambilan,
        status: "menunggu",
        items: orderItems.map((item) => ({
          id_product: item.idProduct,
          nama_product: item.name,
          jumlah: item.quantity,
          harga: item.price,
          subtotal: item.subtotal,
        })),
      },
    });
  } catch (error) {
    await db.rollback();
    console.error(error);
    return res.status(500).json({
      message: "Terjadi kesalahan pada server",
    });
  } finally {
    db.release();
  }
}

export async function getAllOrders(_req: Request, res: Response) {
  try {
    const [orders]: any = await connection.query(
      `SELECT p.id, p.id_user, u.name AS customer_name, u.email,
              p.tanggal_pesanan, p.total_harga, p.jenis_pengambilan, p.status
       FROM pesanan p
       JOIN users u ON u.id = p.id_user
       ORDER BY p.tanggal_pesanan DESC`,
    );

    return res.status(200).json({
      message: "Berhasil mengambil seluruh pesanan",
      data: orders,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      message: "Terjadi kesalahan pada server",
    });
  }
}

export async function getMyOrders(_req: Request, res: Response) {
  try {
    const user = res.locals.user;

    const [orders]: any = await connection.query(
      `SELECT id, tanggal_pesanan, total_harga, jenis_pengambilan, status
       FROM pesanan
       WHERE id_user = ?
       ORDER BY tanggal_pesanan DESC`,
      [user.id],
    );

    return res.status(200).json({
      message: "Berhasil mengambil riwayat pesanan",
      data: orders,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      message: "Terjadi kesalahan pada server",
    });
  }
}

export async function getOrderById(req: Request, res: Response) {
  try {
    if (!isPositiveInteger(req.params.id)) {
      return res.status(400).json({
        message: "ID pesanan tidak valid",
      });
    }

    const orderId = Number(req.params.id);
    const user = res.locals.user;

    const [orders]: any = await connection.query(
      `SELECT p.id, p.id_user, u.name AS customer_name, u.email,
              p.tanggal_pesanan, p.total_harga, p.jenis_pengambilan, p.status
       FROM pesanan p
       JOIN users u ON u.id = p.id_user
       WHERE p.id = ?`,
      [orderId],
    );

    if (orders.length === 0) {
      return res.status(404).json({
        message: "Pesanan tidak ditemukan",
      });
    }

    const order = orders[0];
    if (user.role !== "admin" && order.id_user !== user.id) {
      return res.status(403).json({
        message: "Kamu tidak punya akses ke pesanan ini",
      });
    }

    const [items]: any = await connection.query(
      `SELECT dp.id, dp.id_product, pr.name AS product_name,
              pr.image AS product_image, dp.jumlah, dp.harga, dp.subtotal
       FROM detail_pesanan dp
       JOIN products pr ON pr.id = dp.id_product
       WHERE dp.id_pesanan = ?`,
      [orderId],
    );

    return res.status(200).json({
      message: "Berhasil mengambil detail pesanan",
      data: {
        ...order,
        items,
      },
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      message: "Terjadi kesalahan pada server",
    });
  }
}
