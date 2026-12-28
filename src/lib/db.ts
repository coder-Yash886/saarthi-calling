import { createPool, type Pool } from "mysql2/promise";

const globalDb = globalThis as typeof globalThis & { mysqlPool?: Pool };

export function getDatabase(): Pool {
  if (globalDb.mysqlPool) return globalDb.mysqlPool;
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not configured");

  const parsed = new URL(url);
  if (parsed.protocol !== "mysql:" || !parsed.hostname || parsed.pathname.length < 2) {
    throw new Error("DATABASE_URL must be a MySQL connection URL");
  }

  const pool = createPool({
    host: parsed.hostname,
    port: Number(parsed.port || 3306),
    user: decodeURIComponent(parsed.username),
    password: decodeURIComponent(parsed.password),
    database: decodeURIComponent(parsed.pathname.slice(1)),
    connectionLimit: 5,
    connectTimeout: 10000,
    enableKeepAlive: true,
    ...(process.env.MYSQL_SSL === "true" ? { ssl: { rejectUnauthorized: true, verifyIdentity: true } } : {}),
  });
  globalDb.mysqlPool = pool;
  return pool;
}
