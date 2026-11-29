import "dotenv/config";
import mysql from "mysql2/promise";

const sslEnabled = process.env.DB_SSL === "true";

const pool = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_DATABASE || process.env.DB_NAME || "defaultdb",
  ssl: sslEnabled ? { rejectUnauthorized: false } : undefined,
});

export default pool;
