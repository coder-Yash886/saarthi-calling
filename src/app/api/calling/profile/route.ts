import { currentAccount, response } from "@/lib/calling-auth";
import { getDatabase } from "@/lib/db";

export async function GET() {
  const account = await currentAccount();
  if (!account) return response({}, 401);
  return response({ account });
}

export async function PATCH(req: Request) {
  const account = await currentAccount();
  if (!account) return response({}, 401);
  if (!req.headers.get("content-type")?.startsWith("application/json")) {
    return response({ error: "Unsupported content type." }, 415);
  }

  const input = await req.json().catch(() => null);
  const name = typeof input?.name === "string" ? input.name.trim() : "";
  if (!name || name.length > 100) {
    return response({ error: "Enter a display name (1–100 characters)." }, 400);
  }

  if (account.owner) {
    return response({ ok: true, persisted: false, name });
  }

  try {
    await getDatabase().execute(
      "UPDATE sc_accounts SET name=? WHERE email=?",
      [name, account.email],
    );
    return response({ ok: true, persisted: true, name });
  } catch {
    return response({ error: "Unable to save profile right now." }, 503);
  }
}
