import type { RowDataPacket } from "mysql2";
import { currentAccount, response } from "@/lib/calling-auth";
import { getDatabase } from "@/lib/db";
import { ensureSchema } from "@/lib/schema-bootstrap";

export async function GET() {
  const user = await currentAccount();
  if (!user) return response({}, 401);
  if (user.role !== "Admin") {
    return response({ error: "Your role does not allow this action." }, 403);
  }
  try {
    const db = getDatabase();
    await ensureSchema(db);
    const [logs] = await db.query<RowDataPacket[]>(
      "SELECT id, actor, action, target, details, DATE_FORMAT(created_at,'%Y-%m-%dT%H:%i:%sZ') AS created_at FROM sc_audit_logs ORDER BY id DESC LIMIT 100",
    );
    return response({ logs });
  } catch {
    return response({ error: "Audit log unavailable." }, 503);
  }
}
