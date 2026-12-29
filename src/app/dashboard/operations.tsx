"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import Papa from "papaparse";
import type { Call, Report } from "./data";
import { series } from "./data";
import "./operations.css";

export const modules = [
  "Leads",
  "Campaigns",
  "Call History",
  "Follow-ups",
  "Team",
  "Integrations",
  "Subscription",
];
const stages = ["Hot", "Warm", "Cold", "Converted"];
const roles = ["Admin", "Manager", "Calling Agent"];
type Contact = {
  name: string;
  phone: string;
  status: string;
  consent: boolean;
};
type Lead = Omit<Contact, "consent"> & {
  id: number;
  consent: number;
  followup: string | null;
  blocked: number;
};
type Person = { email: string; name: string; role: string; approved: number };
type Data = {
  leads: Lead[];
  team: Person[];
  user: Person;
  campaigns: { id: number; name: string; state: string; segment: string }[];
  usage: { attempts: number; seconds: number };
};
type Write = (body: object) => Promise<boolean>;
const endpoint = "/api/calling/operations";
const eligible = (l: Lead) => l.consent && !l.blocked;
const options = (items: string[]) =>
  items.map((x) => <option key={x}>{x}</option>);
function day(date: Date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}
function contact(
  name: string,
  phone: string,
  status = "Cold",
  consent = false,
) {
  phone = phone.trim().replace(/[\s()-]/g, "");
  if (/^\d{10}$/.test(phone)) phone = "+91" + phone;
  const stage = stages.find(
    (s) => s.toLowerCase() === status.trim().toLowerCase(),
  );
  if (
    !name.trim() ||
    name.trim().length > 100 ||
    !/^\+[1-9]\d{7,14}$/.test(phone) ||
    !stage
  )
    throw Error("Check the name, phone and status.");
  return { name: name.trim(), phone, status: stage, consent };
}
function Leads({ leads, save, manage }: { leads: Lead[]; save: Write; manage: boolean }) {
  const [q, search] = useState(""),
    [filter, choose] = useState("All"),
    [batch, review] = useState<Contact[]>([]),
    [note, notify] = useState("");
  const shown = leads.filter(
    (l) =>
      (filter === "All" || filter === l.status) &&
      (l.name + " " + l.phone).toLowerCase().includes(q.toLowerCase()),
  );
  async function upload(file: File) {
    review([]);
    notify("Reading CSV…");
    try {
      if (file.size > 1024 * 1024) throw Error("Choose a CSV under 1 MB.");
      const parsed = Papa.parse<Record<string, string>>(await file.text(), {
        header: true,
        skipEmptyLines: "greedy",
        transformHeader: (v) => v.trim().toLowerCase(),
      });
      if (
        parsed.errors.length ||
        !parsed.data.length ||
        parsed.data.length > 500
      )
        throw Error("Use 1–500 rows with matching columns.");
      const seen = new Set(leads.map((l) => l.phone));
      const rows: Contact[] = [];
      const invalid: number[] = [];
      parsed.data.forEach((r, i) => {
        try {
          const row = contact(
            r.name || "",
            r.phone || "",
            r.status || "Cold",
            /^(yes|true|1)$/i.test(r.consent?.trim() || ""),
          );
          if (!seen.has(row.phone)) {
            rows.push(row);
            seen.add(row.phone);
          }
        } catch {
          invalid.push(i + 2);
        }
      });
      review(rows);
      notify(
        rows.length +
          " ready · " +
          (parsed.data.length - invalid.length - rows.length) +
          " duplicates skipped" +
          (invalid.length ? " · Check rows " + invalid.join(", ") : ""),
      );
    } catch (e) {
      notify(e instanceof Error ? e.message : "Unable to read this file.");
    }
  }
  return (
    <>
      <div className="ops-grid">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const form = e.currentTarget,
              d = new FormData(form);
            try {
              const row = contact(
                String(d.get("name")),
                String(d.get("phone")),
                String(d.get("status")),
                d.has("consent"),
              );
              if (await save({ action: "lead", ...row })) form.reset();
            } catch {
              notify("Enter a valid name and phone with country code.");
            }
          }}
        >
          <h3>Add a lead</h3>
          <div className="ops-row">
            <input
              required
              name="name"
              maxLength={100}
              placeholder="Full name"
              aria-label="Full name"
            />
            <input
              type="tel"
              required
              name="phone"
              placeholder="+91 phone number"
              aria-label="Phone"
            />
            <select name="status" aria-label="Lead status" defaultValue="Cold">
              {options(stages)}
            </select>
          </div>
          <label>
            <input type="checkbox" name="consent" /> This person agreed to
            receive calls.
          </label>
          <button>Add lead</button>
          {note && <span role="status">{note}</span>}
        </form>
        <section>
          <h3>Import CSV</h3>
          <p>
            Export from Excel as CSV. Include name and phone, with optional
            status and consent. Use yes only for documented permission.
            Ten-digit numbers use +91.
          </p>
          <div className="ops-row">
            <input
              aria-label="Import CSV"
              type="file"
              accept=".csv,text/csv"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void upload(file);
                e.target.value = "";
              }}
            />
            <a
              href="data:text/csv;charset=utf-8,name%2Cphone%2Cstatus%2Cconsent%0A"
              download="leads.csv"
            >
              Template
            </a>
          </div>
          <span role="status">{note}</span>
          {batch.length > 0 && (
            <>
              <div className="ops-review">
                {batch.map((l) => (
                  <div key={l.phone}>
                    {l.name} · {l.phone} · {l.status} ·{" "}
                    {l.consent ? "Consented" : "On hold"}
                  </div>
                ))}
              </div>
              <button
                onClick={async () => {
                  if (await save({ action: "import", leads: batch })) {
                    review([]);
                    notify("");
                  }
                }}
              >
                Import {batch.length} leads
              </button>
            </>
          )}
        </section>
      </div>
      <div className="ops-row">
        <input
          type="search"
          placeholder="Find a lead"
          aria-label="Find a lead"
          value={q}
          onChange={(e) => search(e.target.value)}
        />
        <select
          aria-label="Filter leads"
          value={filter}
          onChange={(e) => choose(e.target.value)}
        >
          {options(["All", ...stages])}
        </select>
        <span>{shown.length} leads</span>
      </div>
      {!shown.length && (
        <p>No leads match this view. Add a lead or adjust your filters.</p>
      )}
      {shown.map((l) => (
        <section className="ops-row" key={l.id}>
          <div>
            <b>{l.name}</b>
            <p>{l.phone}</p>
          </div>
          <select
            aria-label={"Status for " + l.name}
            value={l.status}
            onChange={(e) =>
              save({ action: "status", id: l.id, status: e.target.value })
            }
          >
            {options(stages)}
          </select>
          {l.blocked ? (
            <b>Do not call</b>
          ) : (
            <label>
              <input
                type="checkbox"
                checked={!!l.consent}
                onChange={(e) =>
                  save({
                    action: "consent",
                    id: l.id,
                    consent: e.target.checked,
                  })
                }
              />{" "}
              Consent recorded
            </label>
          )}
          {eligible(l) ? <a href={"tel:" + l.phone}>Call</a> : null}
          <form
            className="ops-row"
            onSubmit={async (e) => {
              e.preventDefault();
              const date = new Date(
                String(new FormData(e.currentTarget).get("when")),
              );
              await save({
                action: "followup",
                id: l.id,
                date: date.toISOString(),
              });
            }}
          >
            <input
              type="datetime-local"
              aria-label={"Reminder for " + l.name}
              name="when"
              required
            />
            <button>Set reminder</button>
          </form>
          {l.followup && <small>{new Date(l.followup).toLocaleString()}</small>}
          {manage && (
            <button
              type="button"
              onClick={() => save({ action: "delete_lead", id: l.id })}
            >
              Delete
            </button>
          )}
        </section>
      ))}
    </>
  );
}
function Calendar({ leads, save }: { leads: Lead[]; save: Write }) {
  const [date, pick] = useState("");
  const [month, view] = useState(() => new Date());
  const start = new Date(month.getFullYear(), month.getMonth(), 1);
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const counts = new Map<string, number>();
  function select(value: string) {
    pick(value);
    if (value) view(new Date(value + "T12:00:00"));
  }
  function move(delta: number) {
    view(new Date(start.getFullYear(), start.getMonth() + delta, 1));
    pick("");
  }
  const pending = leads
    .filter((l) => l.followup)
    .sort((a, b) => a.followup!.localeCompare(b.followup!));
  for (const lead of pending) {
    const key = day(new Date(lead.followup!));
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const shown = pending.filter(
    (l) => !date || day(new Date(l.followup!)) === date,
  );
  return (
    <>
      <div className="ops-row">
        <input
          aria-label="Follow-up date"
          type="date"
          value={date}
          onChange={(e) => select(e.target.value)}
        />
        <button onClick={() => select(day(new Date()))}>Today</button>
        <button onClick={() => pick("")}>All pending ({pending.length})</button>
      </div>
      <section className="ops-month">
        <div className="ops-row">
          <button aria-label="Previous month" onClick={() => move(-1)}>
            ‹
          </button>
          <b aria-live="polite">
            {start.toLocaleDateString("en", { month: "long", year: "numeric" })}
          </b>
          <button aria-label="Next month" onClick={() => move(1)}>
            ›
          </button>
        </div>
        <div className="ops-days">
          {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((d) => (
            <small key={d}>{d}</small>
          ))}
          {Array.from({ length: days }, (_, i) => {
            const key = day(
              new Date(start.getFullYear(), start.getMonth(), i + 1),
            );
            const count = counts.get(key) ?? 0;
            return (
              <button
                key={key}
                style={
                  i === 0 ? { gridColumnStart: start.getDay() + 1 } : undefined
                }
                aria-label={key + " · " + count + " pending"}
                aria-pressed={date === key}
                aria-current={key === day(new Date()) ? "date" : undefined}
                onClick={() => pick(date === key ? "" : key)}
              >
                {i + 1}
                {count > 0 && <strong>{count}</strong>}
              </button>
            );
          })}
        </div>
      </section>
      <p>
        Times use your device’s time zone. Reminders appear in the dashboard
        while it is open.
      </p>
      {!shown.length && (
        <p>No pending follow-ups here. Schedule one from Leads.</p>
      )}
      {shown.map((l) => (
        <section key={l.id} className="ops-row">
          <b>{l.name}</b>
          <time>{new Date(l.followup!).toLocaleString()}</time>
          {eligible(l) ? (
            <a href={"tel:" + l.phone}>Call {l.phone}</a>
          ) : (
            <span>Calling on hold</span>
          )}
          <button
            onClick={() => save({ action: "followup", id: l.id, date: null })}
          >
            Mark done
          </button>
        </section>
      ))}
    </>
  );
}
function Campaigns({ data, save }: { data: Data; save: Write }) {
  const manage = data.user.role !== "Calling Agent";
  return (
    <>
      <p>
        These controls manage a manual calling queue. Start opens matching leads
        with consent. Pause hides dial links. AI campaigns and calls in progress
        are managed in Samvaad.
      </p>
      {manage && (
        <form
          className="ops-row"
          onSubmit={async (e) => {
            e.preventDefault();
            const f = e.currentTarget;
            if (
              await save({
                action: "campaign",
                ...Object.fromEntries(new FormData(f)),
              })
            )
              f.reset();
          }}
        >
          <input
            name="name"
            required
            maxLength={100}
            placeholder="Campaign name"
            aria-label="Campaign name"
          />
          <select name="segment" aria-label="Audience">
            {options(stages.slice(0, 3))}
          </select>
          <button>Create campaign</button>
        </form>
      )}
      {!data.campaigns.length && (
        <p>No campaigns yet. An admin or manager can create one.</p>
      )}
      {data.campaigns.map((c) => {
        const rows = data.leads.filter(
          (l) => l.status === c.segment && eligible(l),
        );
        const running = c.state === "Running";
        return (
          <section key={c.id}>
            <div className="ops-row">
              <b>{c.name}</b>
              <span>
                {c.segment} · {rows.length} eligible · {c.state}
              </span>
              {manage && (
                <>
                  <button
                    disabled={!running && !rows.length}
                    onClick={() =>
                      save({
                        action: "state",
                        id: c.id,
                        state: running ? "Paused" : "Running",
                      })
                    }
                  >
                    {running ? "Pause" : c.state === "Draft" ? "Start" : "Resume"}
                  </button>
                  <button
                    type="button"
                    onClick={() => save({ action: "delete_campaign", id: c.id })}
                  >
                    Delete
                  </button>
                </>
              )}
            </div>
            {!rows.length && (
              <p>Add matching leads with recorded consent to start.</p>
            )}
            {running &&
              rows.map((l) => (
                <div key={l.id} className="ops-row">
                  <a href={"tel:" + l.phone}>
                    Call {l.name} · {l.phone}
                  </a>
                  <select
                    aria-label={"Update " + l.name}
                    value={l.status}
                    onChange={(e) =>
                      save({
                        action: "status",
                        id: l.id,
                        status: e.target.value,
                      })
                    }
                  >
                    {options(stages)}
                  </select>
                </div>
              ))}
          </section>
        );
      })}
    </>
  );
}
type HistoryCall = Call & { started?: string };
function History({ year, report }: { year: number; report: Report }) {
  const [page, go] = useState(0),
    [result, set] = useState<{ calls: HistoryCall[]; more: boolean }>(),
    [error, fail] = useState(false),
    [attempt, retry] = useState(0);
  useEffect(() => {
    if (report.demo) return;
    const c = new AbortController();
    fetch(endpoint + "?page=" + page + "&year=" + year, {
      signal: AbortSignal.any([c.signal, AbortSignal.timeout(15000)]),
    })
      .then(async (r) => {
        if (r.status === 401) {
          location.replace("/login");
          return;
        }
        if (!r.ok) throw Error();
        const value = await r.json();
        if (!c.signal.aborted) set(value);
      })
      .catch(() => {
        if (!c.signal.aborted) fail(true);
      });
    return () => c.abort();
  }, [page, year, attempt, report.demo]);
  const calls: HistoryCall[] | undefined = report.demo
    ? report.recent
    : result?.calls;
  function load(n: number) {
    fail(false);
    set(undefined);
    go(n);
    retry((x) => x + 1);
  }
  return (
    <>
      <div className="ops-row">
        <b>
          {year} · {report.demo ? "Simulation" : "Completed attempts"}
        </b>
        {!report.demo && <button onClick={() => load(0)}>Refresh</button>}
      </div>
      {error ? (
        <p role="alert">
          Unable to load history.{" "}
          <button onClick={() => load(page)}>Retry</button>
        </p>
      ) : !calls ? (
        <p role="status">Loading calls…</p>
      ) : !calls.length ? (
        <p>No completed calls for this year.</p>
      ) : (
        calls.map((c) => {
          const seconds = Math.max(0, Math.floor(c.elapsed)),
            url = c.details?.recording;
          return (
            <details key={c.id}>
              <summary>
                {c.caller} · {c.agent} · {c.status} · {Math.floor(seconds / 60)}
                m {seconds % 60}s{" "}
                {c.started && " · " + new Date(c.started).toLocaleString()}
              </summary>
              <p>{c.details?.summary || c.details?.failure}</p>
              {url?.startsWith("https://") ? (
                <>
                  <audio controls preload="none" src={url} />
                  <a href={url} target="_blank" rel="noreferrer">
                    Open recording
                  </a>
                </>
              ) : (
                <p>Recording unavailable</p>
              )}
              <h3>Transcript</h3>
              {!c.transcript.length && <p>No transcript received.</p>}
              {c.transcript.map(([speaker, line], i) => (
                <p key={i}>
                  <b>{speaker === "agent" ? c.agent : c.caller}</b> · {line}
                </p>
              ))}
              {!!c.transcript.length && (
                <a
                  download="transcript.txt"
                  href={
                    "data:text/plain;charset=utf-8," +
                    encodeURIComponent(
                      c.transcript.map((t) => t.join(" — ")).join("\n"),
                    )
                  }
                >
                  Download transcript
                </a>
              )}
            </details>
          );
        })
      )}
      {!report.demo && (
        <div className="ops-row">
          <button disabled={!page} onClick={() => load(page - 1)}>
            Previous
          </button>
          Page {page + 1}
          <button disabled={!result?.more} onClick={() => load(page + 1)}>
            Next
          </button>
        </div>
      )}
    </>
  );
}
function Team({ data, save }: { data: Data; save: Write }) {
  return (
    <>
      <p>
        Admins verify registrations and manage roles. Managers run campaigns.
        Calling agents work leads and follow-ups. Approved members can see
        shared call history.
      </p>
      <section>
        <b>
          {data.user.name} · {data.user.role}
        </b>
        <p>{data.user.email}</p>
      </section>
      {data.user.role === "Admin" ? (
        <>
          <p>
            Ask teammates to <Link href="/signup">register</Link> and verify
            their identity before approval.
          </p>
          {!data.team.length && <p>No other registrations yet.</p>}
          {data.team
            .filter((m) => m.email !== data.user.email)
            .map((m) => (
              <form
                key={m.email + m.role + m.approved}
                className="ops-row"
                onSubmit={(e) => {
                  e.preventDefault();
                  const f = new FormData(e.currentTarget);
                  save({
                    action: "team",
                    email: m.email,
                    role: f.get("role"),
                    approved: f.has("approved"),
                  });
                }}
              >
                <div>
                  <b>{m.name}</b>
                  <p>{m.email}</p>
                </div>
                <select
                  aria-label={"Role for " + m.name}
                  name="role"
                  defaultValue={m.role}
                >
                  {options(roles)}
                </select>
                <label>
                  <input
                    type="checkbox"
                    name="approved"
                    defaultChecked={!!m.approved}
                  />{" "}
                  Approved
                </label>
                <button>Save access</button>
              </form>
            ))}
        </>
      ) : (
        <p>Contact an admin to change team access.</p>
      )}
    </>
  );
}
function Subscription({ usage }: { usage: Data["usage"] }) {
  const [rate, change] = useState(""),
    [credits, update] = useState("");
  const used = Number(usage.seconds) / 60;
  return (
    <>
      <div className="ops-grid">
        {[
          ["Starter", "₹0", "Up to 50 leads"],
          ["Growth", "₹999 / month", "Team analytics"],
          ["Enterprise", "Custom quote", "API access"],
        ].map(([plan, price, feature]) => (
          <section key={plan}>
            <h3>{plan}</h3>
            <strong>{price}</strong>
            <p>{feature}</p>
          </section>
        ))}
      </div>
      <Link href="/pricing">Compare plans and annual rates</Link>
      <section>
        <h3>Call credits · This month (UTC)</h3>
        <p>
          {usage.attempts} Samvaad attempts · {used.toFixed(2)} recorded minutes
        </p>
        <p>
          Estimate usage from recorded duration. Check the provider console for
          actual credits, rounding and charges.
        </p>
        <div className="ops-row">
          <label>
            Starting credits{" "}
            <input
              type="number"
              min="0"
              value={credits}
              onChange={(e) => update(e.target.value)}
            />
          </label>
          <label>
            Credits per minute{" "}
            <input
              type="number"
              min="0"
              step="any"
              value={rate}
              onChange={(e) => change(e.target.value)}
            />
          </label>
        </div>
        {rate && credits && +rate >= 0 && +credits >= 0 && (
          <output>
            Estimated usage {(used * +rate).toFixed(2)} · Balance{" "}
            {(+credits - used * +rate).toFixed(2)}
          </output>
        )}
      </section>
    </>
  );
}
export function Operations({
  tab,
  report,
  year,
  refresh,
}: {
  tab: string;
  report: Report;
  year: number;
  refresh: () => void;
}) {
  const [data, set] = useState<Data>(),
    [revision, reload] = useState(0),
    [error, fail] = useState(""),
    [message, notify] = useState(""),
    [busy, lock] = useState(false);
  const history = tab === "Call History",
    integration = tab === "Integrations";
  useEffect(() => {
    if (history || integration) return;
    const controller = new AbortController();
    async function read() {
      try {
        const res = await fetch(endpoint, {
          signal: AbortSignal.any([
            controller.signal,
            AbortSignal.timeout(15000),
          ]),
        });
        if (res.status === 401) {
          location.replace("/login");
          return;
        }
        const value = await res.json();
        if (!res.ok) throw Error(value.error || "Please sign in again.");
        if (!controller.signal.aborted) {
          set(value);
          fail("");
        }
      } catch (e) {
        if (!controller.signal.aborted)
          fail(e instanceof Error ? e.message : "Could not refresh workspace.");
      }
    }
    void read();
    const timer = setInterval(read, 30000);
    return () => {
      controller.abort();
      clearInterval(timer);
    };
  }, [revision, history, integration]);
  async function save(body: object) {
    lock(true);
    notify("");
    fail("");
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(15000),
      });
      if (res.status === 401) {
        location.replace("/login");
        return false;
      }
      const value = await res.json();
      if (!res.ok) throw Error(value.error || "Please sign in again.");
      notify(
        value.count === undefined
          ? "Saved."
          : value.count + " leads added. Existing numbers were skipped.",
      );
      reload((x) => x + 1);
      refresh();
      return true;
    } catch (e) {
      fail(e instanceof Error ? e.message : "Save failed. Please refresh.");
      return false;
    } finally {
      lock(false);
    }
  }
  const months = series(report),
    total = months.reduce((n, m) => n + m.total, 0),
    success = months.reduce((n, m) => n + m.resolved, 0);
  const interested =
    data?.leads.filter((l) => l.status === "Hot" || l.status === "Warm")
      .length || 0;
  const converted =
    data?.leads.filter((l) => l.status === "Converted").length || 0;
  return (
    <div className="ops">
      {tab !== "Analytics" && (
        <h2>
          {tab === "Follow-ups"
            ? "Follow-up calendar"
            : tab === "Leads"
              ? "Lead management"
              : tab === "Team"
                ? "Team management"
                : tab === "Campaigns"
                  ? "Campaign management"
                  : tab}
        </h2>
      )}
      {integration ? (
        <div className="ops-grid">
          <section>
            <h3>CRM import</h3>
            <p>
              Export contacts as CSV with name, phone, status and consent.
              Import in Leads. Matching phone numbers are skipped. Changes do
              not sync back to your CRM.
            </p>
          </section>
          <section>
            <h3>Call events API</h3>
            <code>POST /api/calling/events</code>
            <p>
              Send JSON snapshots with a server-side Bearer token configured as
              CALLING_INGEST_TOKEN. Include id, agent, caller, status,
              startedAt, updatedAt and transcript. Use UTC timestamps.
            </p>
          </section>
          <section>
            <h3>Samvaad</h3>
            <code>POST /api/webhooks/sarvam</code>
            <p>
              Attach a signed call-end webhook in Samvaad. Confirm delivery and
              signing settings before calling. Campaign activation and balance
              stay with the provider.
            </p>
          </section>
        </div>
      ) : history ? (
        <History key={year + String(report.demo)} report={report} year={year} />
      ) : (
        <>
          {error && (
            <p role="alert">
              {error}{" "}
              <button onClick={() => reload((x) => x + 1)}>Retry</button>
            </p>
          )}
          {!data ? (
            !error && <p role="status">Loading workspace…</p>
          ) : (
            <fieldset disabled={busy}>
              {tab === "Analytics" ? (
                <div className="ops-grid">
                  {[
                    ["Total calls", total],
                    ["Successful calls", success],
                    ["Interested leads", interested],
                    [
                      "Conversion rate",
                      data.leads.length
                        ? ((100 * converted) / data.leads.length).toFixed(1) +
                          "%"
                        : "—",
                    ],
                  ].map(([title, n]) => (
                    <section key={title}>
                      <p>{title}</p>
                      <strong>{n}</strong>
                    </section>
                  ))}
                </div>
              ) : null}
              {tab === "Analytics" && (
                <p>
                  {report.demo ? "Simulated" : "Recorded"} calls for {year}.
                  Successful means resolved. Workspace leads are all-time.
                  Interested includes Hot and Warm. Conversion counts{" "}
                  {converted} converted out of {data.leads.length} leads.
                </p>
              )}
              {tab === "Leads" && (
                <Leads
                  leads={data.leads}
                  save={save}
                  manage={data.user.role !== "Calling Agent"}
                />
              )}
              {tab === "Follow-ups" && (
                <Calendar leads={data.leads} save={save} />
              )}
              {tab === "Campaigns" && <Campaigns data={data} save={save} />}
              {tab === "Team" && <Team data={data} save={save} />}
              {tab === "Subscription" && <Subscription usage={data.usage} />}
            </fieldset>
          )}
          <span role="status">{busy ? "Saving…" : message}</span>
        </>
      )}
    </div>
  );
}
