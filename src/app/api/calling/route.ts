import type { RowDataPacket } from "mysql2";
import { getDatabase } from "@/lib/db";
import { authorized, currentAccount, response } from "@/lib/calling-auth";
import { ensureSchema } from "@/lib/schema-bootstrap";

async function rows(sql: string, params: (string | number)[] = []) {
  const [result] = await getDatabase().execute<RowDataPacket[]>(sql, params);
  return result;
}
const live =
  "status IN ('listening','understanding','responding') AND updated_at >= UTC_TIMESTAMP() - INTERVAL 90 SECOND";
const localTime = "DATE_ADD(started_at,INTERVAL 330 MINUTE)";
const period =
  "started_at>=DATE_SUB(?,INTERVAL 330 MINUTE) AND started_at<DATE_SUB(?,INTERVAL 330 MINUTE)";
const counts =
  "COUNT(*) AS total, SUM(status='resolved' OR (status='completed' AND COALESCE(JSON_UNQUOTE(JSON_EXTRACT(details,'$.outcome')),'') NOT IN ('do_not_call','escalated','human_transfer'))) AS resolved, SUM(status='escalated' OR COALESCE(JSON_UNQUOTE(JSON_EXTRACT(details,'$.outcome')),'') IN ('escalated','human_transfer')) AS escalated";
const fields =
  "call_id AS id,agent,caller,status,transcript, TIMESTAMPDIFF(SECOND,started_at,UTC_TIMESTAMP()) AS elapsed";
export async function GET(req: Request) {
  try {
    const account = await currentAccount();
    if (!account) return response({}, 401);
    const year = Number(new URL(req.url).searchParams.get("year"));
    if (!Number.isInteger(year) || year < 2000 || year > 2200)
      return response({}, 400);
    await ensureSchema(getDatabase());
    const source = process.env.SARVAM_WEBHOOK_SECRET
      ? `(
      SELECT call_id,agent,caller,started_at,updated_at,status,transcript,NULL AS details FROM sc_calls
      UNION ALL
      SELECT call_id,agent,caller,started_at,updated_at,status,transcript,details FROM sc_sarvam_attempts
    ) AS calls`
      : `(
      SELECT call_id,agent,caller,started_at,updated_at,status,transcript,NULL AS details FROM sc_calls
    ) AS calls`;
    const range = [year + "-01-01", year + 1 + "-01-01"];
    const [
      monthly,
      previous,
      heat,
      agents,
      active,
      recent,
      quality,
      notes,
      presence,
    ] = await Promise.all([
      rows(
        `SELECT MONTH(${localTime}) AS m,${counts} FROM ${source} WHERE ${period} GROUP BY m`,
        range,
      ),
      rows(`SELECT ${counts} FROM ${source} WHERE ${period}`, [
        year - 1 + "-01-01",
        range[0],
      ]),
      rows(
        `SELECT DAYOFWEEK(${localTime}) AS d,HOUR(${localTime}) AS h,COUNT(*) AS n FROM ${source} WHERE ${period} GROUP BY d,h`,
        range,
      ),
      rows(
        `SELECT agent,${counts},MAX(${live}) AS active FROM ${source} WHERE ${period} GROUP BY agent ORDER BY total DESC LIMIT 50`,
        range,
      ),
      rows(
        `SELECT ${fields} FROM sc_calls WHERE ${live} ORDER BY updated_at DESC LIMIT 20`,
      ),
      rows(
        `SELECT ${fields}${process.env.SARVAM_WEBHOOK_SECRET ? ",details" : ""} FROM ${source} WHERE ${period} ORDER BY updated_at DESC LIMIT 20`,
        range,
      ),
      rows(
        `SELECT ${[0, 1, 2, 3, 4].map((i) => "AVG(JSON_EXTRACT(scores,'$[" + i + "]')+0) AS q" + i).join(",")} FROM sc_calls WHERE scores IS NOT NULL AND ${period}`,
        range,
      ),
      rows("SELECT id,note FROM sc_training ORDER BY id DESC LIMIT 20"),
      rows(`SELECT 1 FROM ${source} LIMIT 1`),
    ]);
    const format = (r: RowDataPacket) => ({
      id: r.id,
      details:
        typeof r.details === "string" ? JSON.parse(r.details) : r.details,
      agent: r.agent,
      caller: r.caller,
      status: r.status,
      elapsed: Number(r.elapsed),
      transcript:
        typeof r.transcript === "string"
          ? JSON.parse(r.transcript)
          : r.transcript,
    });
    return response({
      due: Number(
        (
          await rows(
            "SELECT COUNT(*) n FROM sc_leads WHERE followup<=UTC_TIMESTAMP()",
          ).catch(() => [])
        )[0]?.n || 0,
      ),
      hasCalls: presence.length > 0,
      account: {
        name: account.name,
        photo:
          account.owner &&
          process.env.NODE_ENV === "development" &&
          process.env.LOCAL_PROFILE_PHOTO === "true"
            ? "/api/calling/avatar"
            : "",
        email: account.email,
        role: account.role,
      },
      monthly,
      previous: previous[0],
      heat,
      agents,
      active: active.map(format),
      recent: recent.map(format),
      quality:
        quality[0].q0 === null ? [] : Object.values(quality[0]).map(Number),
      notes,
    });
  } catch {
    return response({ error: "Calling database unavailable" }, 503);
  }
}
export async function POST(req: Request) {
  try {
    if (!(await authorized())) return response({}, 401);
    if (!req.headers.get("content-type")?.startsWith("application/json"))
      return response({}, 415);
    const input = await req.json().catch(() => null);
    if (
      typeof input?.note !== "string" ||
      !input.note.trim() ||
      input.note.length > 1000
    )
      return response({}, 400);
    const db = getDatabase();
    await ensureSchema(db);
    await db.execute("INSERT INTO sc_training(note) VALUES(?)", [
      input.note.trim(),
    ]);
    return response({ ok: true });
  } catch {
    return response({ error: "Calling database unavailable" }, 503);
  }
}
