import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";

test("password hashing and verification", async () => {
  const { hashPassword, verifyPassword } = await import("../src/lib/calling-password.ts");
  const hash = await hashPassword("StrongPass#2026");
  assert.match(hash, /^[a-f0-9]{32}:[a-f0-9]{128}$/);
  assert.equal(await verifyPassword("StrongPass#2026", hash), true);
  assert.equal(await verifyPassword("WrongPass", hash), false);
});

test("integration key verification via Bearer and x-api-key", async () => {
  const { verifyIntegrationKey } = await import("../src/lib/integration-auth.ts");
  process.env.ADMIN_BRIDGE_KEY = "ks_bridge_test_1234567890";

  const reqBearer = new Request("https://example.com", {
    headers: { authorization: "Bearer ks_bridge_test_1234567890" },
  });
  assert.equal(verifyIntegrationKey(reqBearer, "ADMIN_BRIDGE_KEY"), true);

  const reqHeader = new Request("https://example.com", {
    headers: { "x-api-key": "ks_bridge_test_1234567890" },
  });
  assert.equal(verifyIntegrationKey(reqHeader, "ADMIN_BRIDGE_KEY"), true);

  const reqBad = new Request("https://example.com", {
    headers: { authorization: "Bearer wrong_key" },
  });
  assert.equal(verifyIntegrationKey(reqBad, "ADMIN_BRIDGE_KEY"), false);
});

test("sarvam webhook signature verification and attempt parsing", async () => {
  const { verified, parseAttempt } = await import("../src/lib/sarvam.ts");
  const secret = "test_sarvam_secret_123456";
  const ts = String(Math.floor(Date.now() / 1000));
  const payload = JSON.stringify({
    app_id: "Conversatio-test",
    app_version: 5,
    campaign_id: "cmp-1",
    attempt_id: "att-1",
    cohort_id: "coh-1",
    user_identifier: "fac-1",
    user_phone_number: "+919876543210",
    completion_status: "completed",
    connectivity_status: "connected",
    executed_at: "2026-09-03T13:00:00Z",
    interaction_transcript: [{ role: "user", en_text: "Hello" }],
    output_agent_variables: { demo_booked: "yes", call_summary: "Booked" },
  });
  const sig = crypto
    .createHmac("sha256", secret)
    .update(`${ts}.`)
    .update(payload)
    .digest("hex");

  const headers = new Headers({
    "sarvam-timestamp": ts,
    "sarvam-signature": `sha256=${sig}`,
  });
  assert.equal(verified(headers, Buffer.from(payload), secret), true);
  assert.equal(verified(headers, Buffer.from(`${payload} `), secret), false);

  const parsed = parseAttempt(JSON.parse(payload));
  assert.equal(parsed[0], "out:att-1");
  assert.equal(parsed[7], "+919876543210");
});

test("sliding window rate limiter enforces max requests", async () => {
  const { checkRateLimit } = await import("../src/lib/rate-limit.ts");
  const key = "test:ip:" + Date.now();
  assert.equal(checkRateLimit(key, 2, 60_000).allowed, true);
  assert.equal(checkRateLimit(key, 2, 60_000).allowed, true);
  const blocked = checkRateLimit(key, 2, 60_000);
  assert.equal(blocked.allowed, false);
  assert.ok(blocked.retryAfterSeconds >= 1);
});
