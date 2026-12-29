import { authorized, response } from "@/lib/calling-auth";
import { getDatabase } from "@/lib/db";
import { ensureSchema } from "@/lib/schema-bootstrap";
import type { RowDataPacket } from "mysql2";

function isCallingWindowOpen(now = new Date()): boolean {
  const istMinutes = (now.getUTCHours() * 60 + now.getUTCMinutes() + 330) % 1440;
  return istMinutes >= 9 * 60 && istMinutes < 21 * 60;
}

export async function POST(req: Request) {
  try {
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
    const db = getDatabase();
    await ensureSchema(db);
    const [[blocked], [leads]] = await Promise.all([
      db.query<RowDataPacket[]>(
        "SELECT DISTINCT phone,facility_id FROM sc_sarvam_attempts WHERE do_not_call=1 AND (phone IN (?) OR facility_id IN (?))",
        [phones, ids],
      ),
      db.query<RowDataPacket[]>(
        "SELECT phone,consent FROM sc_leads WHERE phone IN (?)",
        [phones],
      ),
    ]);
    const numbers = new Set(blocked.map((b) => b.phone)),
      facilities = new Set(blocked.map((b) => b.facility_id));
    const leadConsent = new Map<string, boolean>(
      leads.map((l) => [String(l.phone), Boolean(l.consent)]),
    );
    const windowOpen = isCallingWindowOpen();
    return response({
      windowOpen,
      callingWindow: "09:00-21:00 IST",
      eligible: rows.map((r) => {
        if (numbers.has(r.phone) || facilities.has(r.identifier)) return false;
        const consent = leadConsent.get(r.phone);
        if (consent === false) return false;
        return true;
      }),
    });
  } catch {
    return response({ error: "Eligibility check unavailable." }, 503);
  }
}
