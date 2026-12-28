import { authorized, response } from "@/lib/calling-auth";
import { getDatabase } from "@/lib/db";
import type { RowDataPacket } from "mysql2";

export async function POST(req: Request) {
  if (!(await authorized())) return response({}, 401);
  if (!process.env.SARVAM_WEBHOOK_SECRET) return response({}, 503);
  if (!req.headers.get("content-type")?.startsWith("application/json"))
    return response({}, 415);
  const rows = await req.json().catch(() => null);
  if (
    !Array.isArray(rows) ||
    !rows.length ||
    rows.length > 500 ||
    rows.some(
      (r) =>
        !r ||
        typeof r.phone !== "string" ||
        !/^\+[1-9]\d{7,14}$/.test(r.phone) ||
        typeof r.identifier !== "string" ||
        !r.identifier.trim() ||
        r.identifier.length > 255,
    )
  )
    return response({}, 400);
  const phones = rows.map((r) => r.phone),
    ids = rows.map((r) => r.identifier);
  const [blocked] = await getDatabase().query<RowDataPacket[]>(
    "SELECT DISTINCT phone,facility_id FROM sc_sarvam_attempts WHERE do_not_call=1 AND (phone IN (?) OR facility_id IN (?))",
    [phones, ids],
  );
  const numbers = new Set(blocked.map((b) => b.phone)),
    facilities = new Set(blocked.map((b) => b.facility_id));
  return response({
    eligible: rows.map(
      (r) => !numbers.has(r.phone) && !facilities.has(r.identifier),
    ),
  });
}
