import { cookies } from "next/headers";
import { createHash, timingSafeEqual } from "node:crypto";
import { getDatabase } from "./db";
import type { RowDataPacket } from "mysql2";
export function digest(value: string) {
  return createHash("sha256").update(value).digest("hex");
}
export function matches(value: unknown, secret?: string) {
  return (
    !!secret &&
    typeof value === "string" &&
    timingSafeEqual(Buffer.from(digest(value)), Buffer.from(digest(secret)))
  );
}
export async function authorized() {
  const token = (await cookies()).get("sc_session")?.value;
  if (!token) return false;
  const [rows] = await getDatabase().execute<RowDataPacket[]>(
    "SELECT 1 FROM sc_sessions WHERE token_hash=? AND expires_at>UTC_TIMESTAMP()",
    [digest(token)],
  );
  return rows.length === 1;
}
export function response(body: unknown, status = 200) {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}
