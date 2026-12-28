if (
  process.env.SARVAM_ISOLATED_TEST !== "1" ||
  process.env.ADMIN_EMAIL !== "test@example.com"
)
  throw Error("Use a disposable local test database and test server only");
import assert from "node:assert/strict";
import crypto from "node:crypto";
const base = "http://127.0.0.1:3033/api/";
const attempt = {
  app_id: "Conversatio-da709aa8-6afe",
  app_version: 5,
  campaign_id: "campaign",
  attempt_id: "one",
  cohort_id: "cohort",
  user_identifier: "facility",
  user_phone_number: "+12025550107",
  completion_status: "completed",
  connectivity_status: "connected",
  executed_at: "2026-09-03T13:00:00+05:30",
  interaction_transcript: [{ role: "user", en_text: "No calls" }],
  output_agent_variables: {
    facility_name: "Sample Hospital",
    demo_booked: "do_not_call",
    do_not_call: "true",
    call_summary: "No more calls",
  },
  recording_url: "https://example.com/test",
};
async function send(
  data,
  code,
  time = String(Math.floor(Date.now() / 1000)),
  tamper = false,
) {
  const body = JSON.stringify(data, null, 2);
  const signature = crypto
    .createHmac("sha256", process.env.SARVAM_WEBHOOK_SECRET)
    .update(time + ".")
    .update(body)
    .digest("hex");
  const r = await fetch(base + "webhooks/sarvam", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "Sarvam-Timestamp": time,
      "Sarvam-Signature": "sha256=" + signature,
    },
    body: body + (tamper ? " " : ""),
  });
  console.log("webhook", r.status);
  assert.equal(r.status, code);
}
(async () => {
  await send(attempt, 401, undefined, true);
  await send(attempt, 401, "1000000000");
  await send({}, 400);
  await send(attempt, 200);
  await send(attempt, 200);
  await send(
    {
      ...attempt,
      attempt_id: "two",
      retry_attempt: 1,
      completion_status: "failed",
      connectivity_status: "no_answer",
      output_agent_variables: null,
      interaction_transcript: null,
    },
    200,
  );
  await send(
    {
      app_id: "other",
      app_version: 1,
      deployment_id: "deployment",
      interaction_id: "inbound",
      user_phone_number: "+12025550108",
      start_datetime: "2026-09-01T01:00:00Z",
    },
    200,
  );
  const r = await fetch(base + "calling/session", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      email: process.env.ADMIN_EMAIL,
      password: process.env.ADMIN_PASSWORD,
    }),
  });
  const cookie = r.headers.get("set-cookie").split(";")[0];
  const report = await fetch(base + "calling?year=2026", {
    headers: { cookie },
  });
  assert.equal(report.status, 200);
  const data = await report.json();
  assert.equal(data.recent.length, 3);
  const c = data.recent.find((c) => c.id === "out:one");
  assert.equal(c.details.dnd, true);
  assert.equal(c.transcript[0][0], "caller");
  assert.equal(data.recent.find((c) => c.id === "out:two").details.retry, 1);
  const check = await fetch(base + "calling/eligibility", {
    method: "POST",
    headers: { cookie, "content-type": "application/json" },
    body: JSON.stringify([
      { phone: "+12025550107", identifier: "other" },
      { phone: "+12025550109", identifier: "facility" },
      { phone: "+12025550110", identifier: "allowed" },
    ]),
  });
  assert.deepEqual((await check.json()).eligible, [false, false, true]);
  console.log(
    "PASS signature, stale, malformed, duplicate, retry, inbound, dashboard and DND",
  );
})();
