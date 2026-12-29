import { randomUUID } from "node:crypto";
import type { RowDataPacket } from "mysql2";
import { response } from "@/lib/calling-auth";
import { getDatabase } from "@/lib/db";
import { verifyIntegrationKey } from "@/lib/integration-auth";
import { ensureSchema } from "@/lib/schema-bootstrap";

const CALL_STATUSES = [
  "listening",
  "understanding",
  "responding",
  "resolved",
  "escalated",
  "missed",
];

function toSqlTime(iso: string) {
  return new Date(iso).toISOString().slice(0, 23).replace("T", " ");
}

export async function GET(req: Request) {
  if (!verifyIntegrationKey(req, "MEETSYNC_API_KEY")) {
    return response({ error: "Unauthorized" }, 401);
  }
  try {
    const db = getDatabase();
    await ensureSchema(db);
    const [followups] = await db.query<RowDataPacket[]>(
      "SELECT id, name, phone, status, consent, DATE_FORMAT(followup,'%Y-%m-%dT%H:%i:00Z') AS followup FROM sc_leads WHERE followup IS NOT NULL ORDER BY followup ASC LIMIT 50",
    );
    return response({ ok: true, followups });
  } catch {
    return response({ error: "MeetSync database unavailable" }, 503);
  }
}

export async function POST(req: Request) {
  if (!verifyIntegrationKey(req, "MEETSYNC_API_KEY")) {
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
      : `meet:${randomUUID()}`;
  const agent = typeof body.agent === "string" ? body.agent.trim() : "";
  const caller = typeof body.caller === "string" ? body.caller.trim() : "";
  const status = typeof body.status === "string" ? body.status : "resolved";
  const nowIso = new Date().toISOString();
  const startedAt = typeof body.startedAt === "string" ? body.startedAt : nowIso;
  const updatedAt = typeof body.updatedAt === "string" ? body.updatedAt : nowIso;
  const transcript = Array.isArray(body.transcript) ? body.transcript : [];
  const scores = body.scores ?? null;

  if (
    !agent ||
    agent.length > 80 ||
    !caller ||
    caller.length > 100 ||
    !CALL_STATUSES.includes(status) ||
    !Number.isFinite(Date.parse(startedAt)) ||
    !Number.isFinite(Date.parse(updatedAt)) ||
    Date.parse(updatedAt) < Date.parse(startedAt) ||
    transcript.length > 500 ||
    !transcript.every(
      (line: unknown) =>
        Array.isArray(line) &&
        line.length === 2 &&
        ["agent", "caller"].includes(line[0]) &&
        typeof line[1] === "string" &&
        line[1].trim().length > 0 &&
        line[1].length <= 2000,
    ) ||
    (scores !== null &&
      (!Array.isArray(scores) ||
        scores.length !== 5 ||
        !scores.every((n: unknown) => typeof n === "number" && Number.isFinite(n) && n >= 0 && n <= 100)))
  ) {
    return response({ error: "Invalid MeetSync payload" }, 400);
  }

  if (
    body.nextFollowUp !== undefined &&
    body.nextFollowUp !== null &&
    (typeof body.nextFollowUp !== "string" || !Number.isFinite(Date.parse(body.nextFollowUp)))
  ) {
    return response({ error: "Invalid nextFollowUp timestamp" }, 400);
  }

  try {
    const db = getDatabase();
    await ensureSchema(db);
    const conn = await db.getConnection();
    try {
      await conn.beginTransaction();
      await conn.execute(
        `INSERT INTO sc_calls (call_id, agent, caller, started_at, updated_at, status, transcript, scores)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE status=VALUES(status), transcript=VALUES(transcript), scores=VALUES(scores), updated_at=VALUES(updated_at)`,
        [
          id,
          agent,
          caller,
          toSqlTime(startedAt).slice(0, 19),
          toSqlTime(updatedAt),
          status,
          JSON.stringify(transcript),
          scores ? JSON.stringify(scores) : null,
        ],
      );

      if (Number.isSafeInteger(body.leadId) && body.nextFollowUp !== undefined) {
        const followupSql =
          body.nextFollowUp === null
            ? null
            : new Date(body.nextFollowUp).toISOString().slice(0, 19).replace("T", " ");
        await conn.execute("UPDATE sc_leads SET followup=? WHERE id=?", [
          followupSql,
          body.leadId,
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
    return response({ error: "MeetSync database unavailable" }, 503);
  }
}
