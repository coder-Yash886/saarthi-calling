import { createHmac, timingSafeEqual } from "node:crypto";

export function verified(headers: Headers, body: Buffer, secret: string) {
  const time = headers.get("sarvam-timestamp") ?? "";
  const sig = headers.get("sarvam-signature") ?? "";
  if (
    !/^\d{10}$/.test(time) ||
    Math.abs(Date.now() / 1000 - Number(time)) > 300 ||
    !/^sha256=[a-f0-9]{64}$/i.test(sig)
  )
    return false;
  const expected = createHmac("sha256", secret)
    .update(time + ".")
    .update(body)
    .digest();
  return timingSafeEqual(expected, Buffer.from(sig.slice(7), "hex"));
}
function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw Error();
  return value as Record<string, unknown>;
}
function field(value: unknown, max = 255, required = false) {
  if (value == null && !required) return "";
  if (
    typeof value !== "string" ||
    value.length > max ||
    (required && !value.trim())
  )
    throw Error();
  return value.trim();
}
function timestamp(value: unknown) {
  const text = field(value, 64);
  if (!text) return null;
  const time = Date.parse(text);
  if (!/(Z|[+-]\d\d:?\d\d)$/.test(text) || !Number.isFinite(time))
    throw Error();
  return time;
}
function sql(time: number) {
  return new Date(time).toISOString().slice(0, 23).replace("T", " ");
}
export function parseAttempt(input: unknown) {
  const p = object(input);
  const inbound = !!p.deployment_id;
  if (inbound === !!p.campaign_id || !Number.isInteger(p.app_version))
    throw Error();
  const app = field(p.app_id, 80, true);
  const phone = field(p.user_phone_number, 16, true);
  if (!/^\+[1-9]\d{7,14}$/.test(phone)) throw Error();
  const interaction = field(p.interaction_id, 255, inbound);
  const id =
    (inbound ? "in:" : "out:") +
    field(inbound ? interaction : p.attempt_id, 120, true);
  const facilityId = field(p.user_identifier, 255, !inbound);
  const completion = field(p.completion_status, 24, !inbound) || "completed";
  const connectivity = field(p.connectivity_status, 24);
  if (
    !["completed", "failed", "partial"].includes(completion) ||
    !["", "connected", "busy", "no_answer", "failed"].includes(connectivity)
  )
    throw Error();
  const duration = p.duration ?? 0,
    retry = p.retry_attempt ?? 0;
  if (
    typeof duration !== "number" ||
    duration < 0 ||
    !Number.isFinite(duration) ||
    typeof retry !== "number" ||
    !Number.isInteger(retry) ||
    retry < 0
  )
    throw Error();
  const end = timestamp(p.end_datetime);
  const start =
    timestamp(p.start_datetime) ??
    timestamp(p.executed_at) ??
    (end === null ? Date.now() : end - duration * 1000);
  const finish = end ?? start + duration * 1000;
  if (finish < start) throw Error();
  const vars = object(p.output_agent_variables ?? {});
  const initial = object(p.initial_agent_variables ?? {});
  const facility = field(vars.facility_name);
  const outcome = field(vars.demo_booked ?? vars.call_outcome, 80);
  const dnd =
    outcome === "do_not_call" ||
    String(vars.do_not_call).toLowerCase() === "true";
  const recording = field(p.recording_url, 8192);
  if (recording && new URL(recording).protocol !== "https:") throw Error();
  const turns = p.interaction_transcript ?? [];
  if (!Array.isArray(turns)) throw Error();
  const transcript = turns.flatMap((turn) => {
    const t = object(turn);
    if (t.role !== "user" && t.role !== "agent") throw Error();
    const line = field(t.indic_text, 20000) || field(t.en_text, 20000);
    return line ? [[t.role === "user" ? "caller" : "agent", line]] : [];
  });
  const details = {
    app,
    version: p.app_version,
    direction: inbound ? "Inbound" : "Outbound",
    interaction,
    campaign: field(p.campaign_id, 255, !inbound),
    cohort: field(p.cohort_id, 255, !inbound),
    deployment: field(p.deployment_id, 255, inbound),
    facility,
    facilityId,
    phone,
    agentPhone: field(p.agent_phone_number, 32),
    duration,
    retry,
    completion,
    connectivity,
    nextAction: field(p.next_action_status),
    failure: field(p.failure_reason, 4000),
    outcome: dnd ? "do_not_call" : outcome,
    summary: field(vars.call_summary, 10000),
    callback: field(vars.callback_datetime, 100),
    recording,
    dnd,
  };
  const status =
    connectivity && connectivity !== "connected" ? connectivity : completion;
  const agent =
    app === "Conversatio-da709aa8-6afe" ? "Hospital Calling Agent" : app;
  const caller = (
    facility ||
    field(initial.user_name) ||
    facilityId ||
    phone
  ).slice(0, 100);
  return [
    id,
    agent,
    caller,
    sql(start),
    sql(finish),
    status,
    JSON.stringify(transcript),
    phone,
    facilityId || null,
    dnd,
    JSON.stringify(details),
  ];
}
