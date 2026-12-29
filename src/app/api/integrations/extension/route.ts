import { randomUUID } from "node:crypto";
import type { RowDataPacket } from "mysql2";
import { response } from "@/lib/calling-auth";
import { getDatabase } from "@/lib/db";
import { verifyIntegrationKey } from "@/lib/integration-auth";
import { ensureSchema } from "@/lib/schema-bootstrap";

const STAGES = ["Hot", "Warm", "Cold", "Converted"];
const CALL_STATUSES = [
  "listening",
  "understanding",
  "responding",
  "resolved",
  "escalated",
  "missed",
];

function toSqlTime(ms: number) {
  return new Date(ms).toISOString().slice(0, 23).replace("T", " ");
}

export async function GET(req: Request) {
  if (!verifyIntegrationKey(req, "EXTENSION_API_KEY")) {
    return response({ error: "Unauthorized" }, 401);
  }

  const phone = new URL(req.url).searchParams.get("phone")?.trim() || "";
  if (!/^\+[1-9]\d{7,14}$/.test(phone)) {
    return response({ error: "Valid E.164 phone parameter is required" }, 400);
  }

  try {
    const db = getDatabase();
    await ensureSchema(db);
    const [[leads], [dnc], [calls]] = await Promise.all([
      db.execute<RowDataPacket[]>(
        "SELECT id, name, phone, status, consent, DATE_FORMAT(followup,'%Y-%m-%dT%H:%i:00Z') AS followup FROM sc_leads WHERE phone=? LIMIT 1",
        [phone],
      ),
      db.execute<RowDataPacket[]>(
        "SELECT 1 FROM sc_sarvam_attempts WHERE phone=? AND do_not_call=1 LIMIT 1",
        [phone],
      ),
      db.execute<RowDataPacket[]>(
        "SELECT call_id AS id, agent, caller, status, started_at, updated_at FROM sc_calls WHERE caller LIKE ? ORDER BY updated_at DESC LIMIT 10",
        [`%${phone}%`],
      ),
    ]);

    return response({
      ok: true,
      lead: leads[0] || null,
      doNotCall: dnc.length > 0,
      recentCalls: calls,
    });
  } catch {
    return response({ error: "Extension database unavailable" }, 503);
  }
}

export async function POST(req: Request) {
  if (!verifyIntegrationKey(req, "EXTENSION_API_KEY")) {
    return response({ error: "Unauthorized" }, 401);
  }
  if (!req.headers.get("content-type")?.startsWith("application/json")) {
    return response({ error: "Unsupported content type" }, 415);
  }

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return response({ error: "Invalid JSON payload" }, 400);
  }

  const id =
    typeof body.id === "string" && body.id.trim()
      ? body.id.trim().slice(0, 128)
      : `ext:${randomUUID()}`;
  const agent = typeof body.agent === "string" ? body.agent.trim() : "";
  const caller = typeof body.caller === "string" ? body.caller.trim() : "";
  const status = typeof body.status === "string" ? body.status : "resolved";
  const durationSeconds =
    typeof body.durationSeconds === "number" &&
    Number.isFinite(body.durationSeconds) &&
    body.durationSeconds >= 0
      ? Math.round(body.durationSeconds)
      : 0;
  const transcript = Array.isArray(body.transcript) ? body.transcript : [];

  if (
    !agent ||
    agent.length > 80 ||
    !caller ||
    caller.length > 100 ||
    !CALL_STATUSES.includes(status) ||
    transcript.length > 500 ||
    !transcript.every(
      (line: unknown) =>
        Array.isArray(line) &&
        line.length === 2 &&
        ["agent", "caller"].includes(line[0]) &&
        typeof line[1] === "string" &&
        line[1].trim().length > 0 &&
        line[1].length <= 2000,
    )
  ) {
    return response({ error: "Invalid extension call payload" }, 400);
  }

  if (body.leadStatus !== undefined && !STAGES.includes(body.leadStatus)) {
    return response({ error: "Invalid leadStatus" }, 400);
  }

  const now = Date.now();
  const startedAt = toSqlTime(now - durationSeconds * 1000).slice(0, 19);
  const updatedAt = toSqlTime(now);

  try {
    const db = getDatabase();
    await ensureSchema(db);
    const conn = await db.getConnection();
    try {
      await conn.beginTransaction();
      await conn.execute(
        `INSERT INTO sc_calls (call_id, agent, caller, started_at, updated_at, status, transcript, scores)
         VALUES (?, ?, ?, ?, ?, ?, ?, NULL)
         ON DUPLICATE KEY UPDATE status=VALUES(status), transcript=VALUES(transcript), updated_at=VALUES(updated_at)`,
        [id, agent, caller, startedAt, updatedAt, status, JSON.stringify(transcript)],
      );

      if (
        typeof body.phone === "string" &&
        /^\+[1-9]\d{7,14}$/.test(body.phone) &&
        body.leadStatus
      ) {
        await conn.execute("UPDATE sc_leads SET status=? WHERE phone=?", [
          body.leadStatus,
          body.phone,
        ]);
      }
      await conn.commit();
    } catch (e) {
      await conn.rollback();
      throw e;
    } finally {
      conn.release();
    }

    return response({ ok: true, id }, 201);
  } catch {
    return response({ error: "Extension database unavailable" }, 503);
  }
}
