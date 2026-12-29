import { matches, response } from "@/lib/calling-auth";
import { getDatabase } from "@/lib/db";
import { ensureSchema } from "@/lib/schema-bootstrap";
function valid(v: unknown, n: number) {
  return typeof v === "string" && v.trim().length > 0 && v.length <= n;
}
export async function POST(req: Request) {
  const key = process.env.CALLING_INGEST_TOKEN;
  if (
    !key ||
    key.length < 32 ||
    !matches(req.headers.get("authorization"), "Bearer " + key)
  )
    return response({}, 401);
  const event = await req.json().catch(() => null);
  if (!event) return response({}, 400);
  const {
    id,
    agent,
    caller,
    startedAt,
    updatedAt,
    status,
    transcript = [],
    scores = null,
  } = event;
  if (
    !valid(id, 128) ||
    !valid(agent, 80) ||
    !valid(caller, 100) ||
    ![
      "listening",
      "understanding",
      "responding",
      "resolved",
      "escalated",
      "missed",
    ].includes(status) ||
    ![startedAt, updatedAt].every(
      (t) =>
        typeof t === "string" &&
        t.endsWith("Z") &&
        Number.isFinite(Date.parse(t)),
    ) ||
    Date.parse(updatedAt) < Date.parse(startedAt) ||
    !Array.isArray(transcript) ||
    transcript.length > 500 ||
    !transcript.every(
      (line) =>
        Array.isArray(line) &&
        ["agent", "caller"].includes(line[0]) &&
        valid(line[1], 2000) &&
        line.length === 2,
    ) ||
    (scores !== null &&
      (!Array.isArray(scores) ||
        scores.length !== 5 ||
        !scores.every((n) => Number.isFinite(n) && n >= 0 && n <= 100)))
  )
    return response({ error: "Invalid call snapshot" }, 400);
  const sqlTime = (t: string) =>
    new Date(t).toISOString().slice(0, 23).replace("T", " ");
  try {
    const db = getDatabase();
    await ensureSchema(db);
    await db.execute(
      `INSERT INTO sc_calls (call_id,agent,caller,started_at,updated_at,status,transcript,scores) VALUES(?,?,?,?,?,?,?,?)
 ON DUPLICATE KEY UPDATE status=IF(updated_at<VALUES(updated_at),VALUES(status),status),
 transcript=IF(updated_at<VALUES(updated_at),VALUES(transcript),transcript),
 scores=IF(updated_at<VALUES(updated_at),VALUES(scores),scores),updated_at=GREATEST(updated_at,VALUES(updated_at))`,
      [
        id,
        agent,
        caller,
        sqlTime(startedAt).slice(0, 19),
        sqlTime(updatedAt),
        status,
        JSON.stringify(transcript),
        scores ? JSON.stringify(scores) : null,
      ],
    );
    return response({ ok: true });
  } catch {
    return response({ error: "Calling database unavailable" }, 503);
  }
}
