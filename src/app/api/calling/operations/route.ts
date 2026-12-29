import { currentAccount, response } from "@/lib/calling-auth";
import { getDatabase } from "@/lib/db";
import { ensureSchema, recordAudit } from "@/lib/schema-bootstrap";
import type { RowDataPacket, ResultSetHeader } from "mysql2";

const stages = ["Hot", "Warm", "Cold", "Converted"];
const roles = ["Admin", "Manager", "Calling Agent"];
const unavailable = () =>
  response(
    {
      error:
        "Workspace unavailable. Check the database connection and workspace migrations.",
    },
    503,
  );
const invalid = () =>
  response({ error: "Check your selection and try again." }, 400);
async function rows(sql: string, values: (string | number)[] = []) {
  return (await getDatabase().execute<RowDataPacket[]>(sql, values))[0];
}
export async function GET(req: Request) {
  try {
    const user = await currentAccount();
    if (!user) return response({}, 401);
    const db = getDatabase();
    await ensureSchema(db);
    const query = new URL(req.url).searchParams;
    if (query.has("page")) {
      const page = Number(query.get("page")),
        year = Number(query.get("year"));
      if (
        !Number.isSafeInteger(page) ||
        page < 0 ||
        page > 100000 ||
        !Number.isInteger(year) ||
        year < 2000 ||
        year > 2200
      )
        return invalid();
      const calls = await rows(
        `SELECT t.*, DATE_FORMAT(started_at,'%Y-%m-%dT%H:%i:%sZ') AS started_utc FROM (
 SELECT call_id,caller,agent,started_at,status,transcript,TIMESTAMPDIFF(SECOND,started_at,updated_at) AS duration,NULL AS details FROM sc_calls WHERE status IN ('resolved','escalated','missed')
 UNION ALL SELECT call_id,caller,agent,started_at,status,transcript,0,details FROM sc_sarvam_attempts
 ) t WHERE started_at>=DATE_SUB(?,INTERVAL 330 MINUTE) AND started_at<DATE_SUB(?,INTERVAL 330 MINUTE)
 ORDER BY started_at DESC,call_id LIMIT 21 OFFSET ${page * 20}`,
        [year + "-01-01", year + 1 + "-01-01"],
      );
      const decode = (x: unknown) =>
        typeof x === "string" ? JSON.parse(x) : x;
      return response({
        more: calls.length > 20,
        calls: calls.slice(0, 20).map((c) => {
          const details = decode(c.details);
          return {
            id: c.call_id,
            caller: c.caller,
            agent: c.agent,
            started: c.started_utc,
            status: c.status,
            elapsed: details?.duration ?? c.duration,
            details,
            transcript: decode(c.transcript),
          };
        }),
      });
    }
    const [leads, campaigns, team, usage] = await Promise.all([
      rows(
        "SELECT id,name,phone,status,consent,DATE_FORMAT(followup,'%Y-%m-%dT%H:%i:00Z') AS followup,EXISTS(SELECT 1 FROM sc_sarvam_attempts a WHERE a.phone=l.phone AND a.do_not_call=1) AS blocked FROM sc_leads l ORDER BY id DESC",
      ),
      rows("SELECT * FROM sc_campaigns ORDER BY id DESC"),
      user.role === "Admin"
        ? rows(
            "SELECT a.email,a.name,a.approved,COALESCE(r.access_role,'Calling Agent') AS role FROM sc_accounts a LEFT JOIN sc_roles r ON a.email=r.email ORDER BY approved,name",
          )
        : [],
      rows(
        "SELECT COUNT(*) attempts,COALESCE(SUM(JSON_UNQUOTE(JSON_EXTRACT(details,'$.duration'))+0),0) seconds FROM sc_sarvam_attempts WHERE started_at>=DATE_FORMAT(UTC_TIMESTAMP(),'%Y-%m-01')",
      ),
    ]);
    return response({ leads, campaigns, team, user, usage: usage[0] });
  } catch {
    return unavailable();
  }
}
export async function POST(req: Request) {
  try {
    const user = await currentAccount();
    if (!user) return response({}, 401);
    if (!req.headers.get("content-type")?.startsWith("application/json"))
      return invalid();
    const p = await req.json().catch(() => null);
    if (!p) return invalid();
    const db = getDatabase();
    await ensureSchema(db);
    const forbidden = () =>
      response({ error: "Your role does not allow this action." }, 403);
    if (p.action === "team") {
      if (user.role !== "Admin") return forbidden();
      if (
        typeof p.email !== "string" ||
        p.email.toLowerCase() === user.email.toLowerCase() ||
        !roles.includes(p.role) ||
        typeof p.approved !== "boolean"
      )
        return invalid();
      const conn = await db.getConnection();
      try {
        await conn.beginTransaction();
        const [accounts] = await conn.execute<RowDataPacket[]>(
          "SELECT email FROM sc_accounts WHERE email=? FOR UPDATE",
          [p.email],
        );
        if (!accounts.length || accounts[0].email !== p.email) {
          await conn.rollback();
          return invalid();
        }
        await conn.execute(
          "INSERT INTO sc_roles VALUES (?,?) ON DUPLICATE KEY UPDATE access_role=VALUES(access_role)",
          [p.email, p.role],
        );
        await conn.execute("UPDATE sc_accounts SET approved=? WHERE email=?", [
          p.approved,
          p.email,
        ]);
        if (!p.approved)
          await conn.execute("DELETE FROM sc_member_sessions WHERE email=?", [
            p.email,
          ]);
        await conn.commit();
      } catch (e) {
        await conn.rollback();
        throw e;
      } finally {
        conn.release();
      }
      await recordAudit(db, user.email, "team_update", p.email, { role: p.role, approved: p.approved });
      return response({ ok: true });
    }
    if (p.action === "import") {
      if (!Array.isArray(p.leads) || !p.leads.length || p.leads.length > 500)
        return invalid();
      const values = [];
      for (const l of p.leads) {
        if (
          typeof l?.name !== "string" ||
          !l.name.trim() ||
          l.name.length > 100 ||
          typeof l.phone !== "string" ||
          !/^\+[1-9]\d{7,14}$/.test(l.phone) ||
          !stages.includes(l.status) ||
          typeof l.consent !== "boolean"
        )
          return invalid();
        values.push([l.name.trim(), l.phone, l.status, l.consent]);
      }
      const [result] = await db.query<ResultSetHeader>(
        "INSERT IGNORE INTO sc_leads(name,phone,status,consent) VALUES ?",
        [values],
      );
      return response({ count: result.affectedRows });
    }
    if (p.action === "campaign") {
      if (user.role === "Calling Agent") return forbidden();
      if (
        typeof p.name !== "string" ||
        !p.name.trim() ||
        p.name.length > 100 ||
        !stages.slice(0, 3).includes(p.segment)
      )
        return invalid();
      await db.execute("INSERT INTO sc_campaigns(name,segment) VALUES (?,?)", [
        p.name.trim(),
        p.segment,
      ]);
      return response({ ok: true });
    }
    if (p.action === "lead") {
      if (
        typeof p.name !== "string" ||
        !p.name.trim() ||
        p.name.length > 100 ||
        typeof p.phone !== "string" ||
        !/^\+[1-9]\d{7,14}$/.test(p.phone) ||
        !stages.includes(p.status) ||
        typeof p.consent !== "boolean"
      )
        return invalid();
      const [result] = await db.execute<ResultSetHeader>(
        "INSERT IGNORE INTO sc_leads(name,phone,status,consent) VALUES (?,?,?,?)",
        [p.name.trim(), p.phone, p.status, p.consent],
      );
      if (!result.affectedRows)
        return response({ error: "A lead with this phone already exists." }, 409);
      await recordAudit(db, user.email, "lead_create", p.phone, { id: result.insertId });
      return response({ ok: true, id: result.insertId }, 201);
    }
    if (p.action === "opt_out") {
      if (typeof p.phone !== "string" || !/^\+[1-9]\d{7,14}$/.test(p.phone))
        return invalid();
      await db.execute("UPDATE sc_leads SET consent=0 WHERE phone=?", [p.phone]);
      await recordAudit(db, user.email, "opt_out", p.phone);
      return response({ ok: true });
    }
    if (p.action === "retention_delete") {
      if (user.role !== "Admin") return forbidden();
      if (typeof p.phone !== "string" || !/^\+[1-9]\d{7,14}$/.test(p.phone))
        return invalid();
      const conn = await db.getConnection();
      try {
        await conn.beginTransaction();
        await conn.execute("DELETE FROM sc_leads WHERE phone=?", [p.phone]);
        await conn.execute("DELETE FROM sc_sarvam_attempts WHERE phone=?", [p.phone]);
        await conn.commit();
      } catch (e) {
        await conn.rollback();
        throw e;
      } finally {
        conn.release();
      }
      await recordAudit(db, user.email, "retention_delete", p.phone);
      return response({ ok: true });
    }
    if (!Number.isSafeInteger(p.id)) return invalid();
    if (p.action === "delete_lead") {
      if (user.role === "Calling Agent") return forbidden();
      const [result] = await db.execute<ResultSetHeader>(
        "DELETE FROM sc_leads WHERE id=?",
        [p.id],
      );
      if (!result.affectedRows) return response({ error: "Lead not found." }, 404);
      await recordAudit(db, user.email, "lead_delete", String(p.id));
      return response({ ok: true });
    }
    if (p.action === "delete_campaign") {
      if (user.role === "Calling Agent") return forbidden();
      const [result] = await db.execute<ResultSetHeader>(
        "DELETE FROM sc_campaigns WHERE id=?",
        [p.id],
      );
      if (!result.affectedRows)
        return response({ error: "Campaign not found." }, 404);
      await recordAudit(db, user.email, "campaign_delete", String(p.id));
      return response({ ok: true });
    }
    if (p.action === "state") {
      if (user.role === "Calling Agent") return forbidden();
      if (!["Running", "Paused"].includes(p.state)) return invalid();
      const [result] = await db.execute<ResultSetHeader>(
        p.state === "Paused"
          ? "UPDATE sc_campaigns SET state='Paused' WHERE id=? AND state='Running'"
          : "UPDATE sc_campaigns c SET state='Running' WHERE id=? AND state IN ('Draft','Paused') AND EXISTS(SELECT 1 FROM sc_leads l WHERE l.status=c.segment AND consent=1 AND NOT EXISTS(SELECT 1 FROM sc_sarvam_attempts a WHERE a.phone=l.phone AND a.do_not_call=1))",
        [p.id],
      );
      if (!result.affectedRows)
        return response(
          { error: "Refresh the queue and check for eligible leads." },
          409,
        );
      await recordAudit(db, user.email, "campaign_state", String(p.id), { state: p.state });
    } else if (
      p.action === "followup" &&
      (p.date === null ||
        (typeof p.date === "string" && Number.isFinite(Date.parse(p.date))))
    ) {
      const [result] = await db.execute<ResultSetHeader>(
        "UPDATE sc_leads SET followup=? WHERE id=?",
        [
          p.date === null
            ? null
            : new Date(p.date).toISOString().slice(0, 19).replace("T", " "),
          p.id,
        ],
      );
      if (!result.affectedRows) return response({ error: "Lead not found." }, 404);
    } else if (p.action === "status" && stages.includes(p.status)) {
      const [result] = await db.execute<ResultSetHeader>(
        "UPDATE sc_leads SET status=? WHERE id=?",
        [p.status, p.id],
      );
      if (!result.affectedRows) return response({ error: "Lead not found." }, 404);
    } else if (p.action === "consent" && typeof p.consent === "boolean") {
      const [result] = await db.execute<ResultSetHeader>(
        "UPDATE sc_leads SET consent=? WHERE id=?",
        [p.consent, p.id],
      );
      if (!result.affectedRows) return response({ error: "Lead not found." }, 404);
      await recordAudit(db, user.email, "consent_change", String(p.id), { consent: p.consent });
    } else return invalid();
    return response({ ok: true });
  } catch {
    return unavailable();
  }
}
