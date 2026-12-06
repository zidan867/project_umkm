import express from "express";
import cors from "cors";
import { PORT } from "./config/config.ts";
import authRoutes from "./routes/auth.routes.ts";
import cartRoutes from "./routes/cart.routes.ts";
import categoriesRoutes from "./routes/categories.routes.ts";
import ordersRoutes from "./routes/orders.routes.ts";
import productRoutes from "./routes/product.routes.ts";
import userRoutes from "./routes/user.routes.ts";

const app = express();

app.use(cors());
app.use(express.json({ limit: "10mb" }));

app.use("/api", authRoutes);
app.use("/api", categoriesRoutes);
app.use("/api", cartRoutes);
app.use("/api", userRoutes);
app.use("/api", productRoutes);
app.use("/api", ordersRoutes);
app.get("/", (req, res) => {
  res.json({ message: "API UMKM berjalan" });
});

app.listen(PORT, () => {
  console.log(`Server berjalan di http://localhost:${PORT}`);
});
