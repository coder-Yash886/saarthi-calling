import { createHash, timingSafeEqual } from "node:crypto";

export type IntegrationKeyName =
  | "ADMIN_BRIDGE_KEY"
  | "EXTENSION_API_KEY"
  | "MEETSYNC_API_KEY";

function constantTimeEquals(a: string, b: string): boolean {
  const da = createHash("sha256").update(a).digest();
  const db = createHash("sha256").update(b).digest();
  return timingSafeEqual(da, db);
}

export function verifyIntegrationKey(
  req: Request,
  envKeyName: IntegrationKeyName,
): boolean {
  const secret = process.env[envKeyName]?.trim();
  if (!secret || secret.length < 16) return false;

  const authHeader = req.headers.get("authorization");
  if (authHeader && constantTimeEquals(authHeader, `Bearer ${secret}`)) {
    return true;
  }

  const apiKeyHeader = req.headers.get("x-api-key");
  if (apiKeyHeader && constantTimeEquals(apiKeyHeader, secret)) {
    return true;
  }

  return false;
}
