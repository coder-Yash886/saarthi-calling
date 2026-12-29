import type { ResultSetHeader, RowDataPacket } from "mysql2";
import { response } from "@/lib/calling-auth";
import { getDatabase } from "@/lib/db";
import { verifyIntegrationKey } from "@/lib/integration-auth";
import { ensureSchema } from "@/lib/schema-bootstrap";

const STAGES = ["Hot", "Warm", "Cold", "Converted"];

export async function GET(req: Request) {
  if (!verifyIntegrationKey(req, "ADMIN_BRIDGE_KEY")) {
    return response({ error: "Unauthorized" }, 401);
  }
  try {
    const db = getDatabase();
    await ensureSchema(db);
    const [[leads], [campaigns], [calls], [team], [recentCalls]] =
      await Promise.all([
        db.query<RowDataPacket[]>("SELECT COUNT(*) AS count FROM sc_leads"),
        db.query<RowDataPacket[]>("SELECT COUNT(*) AS count FROM sc_campaigns"),
        db.query<RowDataPacket[]>("SELECT COUNT(*) AS count FROM sc_calls"),
        db.query<RowDataPacket[]>("SELECT COUNT(*) AS count FROM sc_accounts"),
        db.query<RowDataPacket[]>(
          "SELECT call_id AS id, agent, caller, status, started_at, updated_at FROM sc_calls ORDER BY updated_at DESC LIMIT 10",
        ),
      ]);
    return response({
      ok: true,
      leadsCount: Number(leads[0]?.count || 0),
      campaignsCount: Number(campaigns[0]?.count || 0),
      callsCount: Number(calls[0]?.count || 0),
      teamCount: Number(team[0]?.count || 0),
      recentCalls,
    });
  } catch {
    return response({ error: "Bridge database unavailable" }, 503);
  }
}

export async function POST(req: Request) {
  if (!verifyIntegrationKey(req, "ADMIN_BRIDGE_KEY")) {
    return response({ error: "Unauthorized" }, 401);
  }
  if (!req.headers.get("content-type")?.startsWith("application/json")) {
    return response({ error: "Unsupported content type" }, 415);
  }

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return response({ error: "Invalid JSON payload" }, 400);
  }

  const db = getDatabase();
  try {
    await ensureSchema(db);
    if (body.action === "create_lead") {
      if (
        typeof body.name !== "string" ||
        !body.name.trim() ||
        body.name.length > 100 ||
        typeof body.phone !== "string" ||
        !/^\+[1-9]\d{7,14}$/.test(body.phone) ||
        !STAGES.includes(body.status) ||
        typeof body.consent !== "boolean"
      ) {
        return response({ error: "Invalid lead fields" }, 400);
      }
      const [res] = await db.execute<ResultSetHeader>(
        "INSERT IGNORE INTO sc_leads (name, phone, status, consent) VALUES (?, ?, ?, ?)",
        [body.name.trim(), body.phone, body.status, body.consent],
      );
      return response({ ok: true, inserted: res.affectedRows > 0, id: res.insertId });
    }

    if (body.action === "update_lead_status") {
      if (!Number.isSafeInteger(body.id) || body.id <= 0 || !STAGES.includes(body.status)) {
        return response({ error: "Invalid lead id or status" }, 400);
      }
      const [res] = await db.execute<ResultSetHeader>(
        "UPDATE sc_leads SET status=? WHERE id=?",
        [body.status, body.id],
      );
      if (!res.affectedRows) return response({ error: "Lead not found" }, 404);
      return response({ ok: true });
    }

    if (body.action === "create_training_note") {
      if (
        typeof body.note !== "string" ||
        !body.note.trim() ||
        body.note.length > 1000
      ) {
        return response({ error: "Invalid training note" }, 400);
      }
      await db.execute("INSERT INTO sc_training (note) VALUES (?)", [
        body.note.trim(),
      ]);
      return response({ ok: true });
    }

    return response({ error: "Unknown bridge action" }, 400);
  } catch {
    return response({ error: "Bridge database unavailable" }, 503);
  }
}
