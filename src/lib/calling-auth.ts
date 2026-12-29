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
  return !!(await currentAccount());
}
export async function currentAccount() {
  const token = (await cookies()).get("sc_session")?.value;
  if (!token) return null;
  const member = token.startsWith("member_");
  const [rows] = await getDatabase().execute<RowDataPacket[]>(
    member
      ? "SELECT a.email,a.name,r.access_role FROM sc_member_sessions s JOIN sc_accounts a ON a.email=s.email LEFT JOIN sc_roles r ON r.email=a.email WHERE s.token_hash=? AND s.expires_at>UTC_TIMESTAMP() AND a.approved=1"
      : "SELECT 1 FROM sc_sessions WHERE token_hash=? AND expires_at>UTC_TIMESTAMP()",
    [digest(token)],
  );
  if (!rows.length) return null;
  return member
    ? {
        email: rows[0].email,
        name: rows[0].name,
        role: rows[0].access_role || "Calling Agent",
        owner: false,
      }
    : {
        email: process.env.ADMIN_EMAIL || "",
        name: process.env.ADMIN_NAME || "Karya Saarthi",
        role: "Admin",
        owner: true,
      };
}
export function response(body: unknown, status = 200) {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}
