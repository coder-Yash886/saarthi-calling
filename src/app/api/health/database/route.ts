import { getDatabase } from "@/lib/db";
import { ensureSchema } from "@/lib/schema-bootstrap";

export async function GET() {
  try {
    const db = getDatabase();
    await db.query("SELECT 1");
    await ensureSchema(db);
    return Response.json(
      { status: "connected" },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return Response.json(
      { status: "unavailable" },
      {
        status: 503,
        headers: { "Cache-Control": "no-store" },
      },
    );
  }
}
