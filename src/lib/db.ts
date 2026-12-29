import { createConnection } from "node:net";
import { createPool, type Pool } from "mysql2/promise";

const globalDb = globalThis as typeof globalThis & { mysqlPool?: Pool };

export function getDatabase(): Pool {
  if (globalDb.mysqlPool) return globalDb.mysqlPool;
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not configured");

  const parsed = new URL(url);
  if (
    parsed.protocol !== "mysql:" ||
    !parsed.hostname ||
    parsed.pathname.length < 2
  ) {
    throw new Error("DATABASE_URL must be a MySQL connection URL");
  }

  const pool = createPool({
    host: parsed.hostname,
    port: Number(parsed.port || 3306),
    user: decodeURIComponent(parsed.username),
    password: decodeURIComponent(parsed.password),
    database: decodeURIComponent(parsed.pathname.slice(1)),
    connectionLimit: 5,
    queueLimit: 40,
    maxIdle: 4,
    idleTimeout: 15000,
    // connectTimeout only covers the handshake. Recycle stalled TCP sockets
    // so a network change cannot leave all five pool slots occupied.
    stream: () => {
      const socket = createConnection({
        host: parsed.hostname,
        port: Number(parsed.port || 3306),
        keepAlive: true,
        keepAliveInitialDelay: 5000,
      });
      socket.setTimeout(20000, () =>
        socket.destroy(new Error("MySQL socket timed out")),
      );
      return socket;
    },
    connectTimeout: 10000,
    enableKeepAlive: true,
    ...(process.env.MYSQL_SSL === "true"
      ? { ssl: { rejectUnauthorized: true, verifyIdentity: true } }
      : { allowPublicKeyRetrieval: true }),
  });
  globalDb.mysqlPool = pool;
  return pool;
}
