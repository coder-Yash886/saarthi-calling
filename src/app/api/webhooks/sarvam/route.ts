import { getDatabase } from "@/lib/db";
import { response } from "@/lib/calling-auth";
import { parseAttempt, verified } from "@/lib/sarvam";

export async function POST(req: Request) {
  const secret = process.env.SARVAM_WEBHOOK_SECRET;
  if (!secret) return response({ error: "Webhook unavailable" }, 503);
  const chunks: Uint8Array[] = [];
  let size = 0;
  const stream = req.body?.getReader();
  if (stream)
    while (true) {
      const { done, value } = await stream.read();
      if (done) break;
      size += value.length;
      if (size > 2 * 1024 * 1024) {
        await stream.cancel();
        return response({}, 413);
      }
      chunks.push(value);
    }
  const raw = Buffer.concat(chunks);
  if (!verified(req.headers, raw, secret)) {
    console.warn("Rejected Sarvam delivery: invalid signature or timestamp");
    return response({}, 401);
  }
  let values;
  try {
    values = parseAttempt(JSON.parse(raw.toString("utf8")));
  } catch {
    console.warn("Rejected Sarvam delivery: invalid payload");
    return response({}, 400);
  }
  try {
    await getDatabase().execute(
      `INSERT INTO sc_sarvam_attempts
 (call_id,agent,caller,started_at,updated_at,status,transcript,phone,facility_id,do_not_call,details)
 VALUES(?,?,?,?,?,?,?,?,?,?,?) ON DUPLICATE KEY UPDATE call_id=call_id`,
      values,
    );
    return response({ ok: true });
  } catch {
    console.error("Sarvam delivery storage unavailable");
    return response({}, 503);
  }
}
