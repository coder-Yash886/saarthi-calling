"use client";

import Link from "next/link";
import Image from "next/image";
import { useRef, useState } from "react";
import { ArrowUpRight, Bell, Settings, X } from "lucide-react";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Heatmap, Performance, Mini, Monthly } from "./charts";
import "./overview.css";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { series, type Report, type Call } from "./data";
const metrics = ["Incoming Calls", "AI Handled Calls", "Human Escalations"];
const tabs = [
  "Overview",
  "Analytics",
  "Live Calls",
  "AI Agents",
  "Conversations",
  "Training",
];
const routes = [
  ["Leads & dialer", "leads"],
  ["Follow-ups", "followups"],
  ["Pipeline", "pipeline"],
  ["Team", "team"],
];
const phases = ["Listening", "Understanding", "Responding"];
function Clock({ elapsed }: { elapsed: number }) {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(timer);
  }, []);
  const t = Math.max(0, elapsed + tick);
  return (
    <>
      {[Math.floor(t / 3600), Math.floor(t / 60) % 60, t % 60]
        .map((n) => String(n).padStart(2, "0"))
        .join(":")}
    </>
  );
}
function Voice({ call }: { call?: Call }) {
  return (
    <div className="voice" aria-hidden="true">
      <div className="sound">
        {Array.from({ length: 112 }, (_, i) => (
          <i
            key={i}
            style={{
              height: Math.round(
                8 + 49 * Math.abs(Math.cos(i * 0.38) * Math.sin(i * 1.89)),
              ),
            }}
          />
        ))}
      </div>
      <svg viewBox="0 0 220 220">
        <defs>
          <linearGradient id="ocean" x1="0" y1="0" x2=".85" y2="1">
            <stop stopColor="#50baff" />
            <stop offset=".32" stopColor="#d2f4ff" />
            <stop offset=".64" stopColor="#1769ff" />
            <stop offset=".83" stopColor="#64c2ff" />
            <stop offset="1" stopColor="#edfaff" />
          </linearGradient>
        </defs>
        {Array.from({ length: 38 }, (_, i) => (
          <path
            key={i}
            d={`M${119 - i * 0.55} ${6 + i * 0.48} C${4 + i * 1.5} ${21 + i * 0.2} ${-12 + i * 0.94} ${193 - i * 0.56} 110 ${201 - i * 0.72} C${221 - i * 0.52} ${207 - i * 0.9} ${225 - i * 0.6} ${76 + i * 0.55} ${157 + i * 0.4} ${59 + i * 0.45}`}
            fill="none"
            stroke={i % 7 === 0 ? "#ffffff" : "url(#ocean)"}
            strokeWidth={i % 7 === 0 ? 0.7 : 3}
            opacity=".68"
            transform={`rotate(${i * 0.94 - 16} 110 110)`}
          />
        ))}
      </svg>
      <strong>
        {call ? (
          <Clock key={call.elapsed} elapsed={call.elapsed} />
        ) : (
          "00:00:00"
        )}
      </strong>
    </div>
  );
}
function Agents({ report, full = false }: { report: Report; full?: boolean }) {
  return (
    <div className="agent-list">
      {!report.agents.length && (
        <div className="empty">
          <span className="agent-symbol" />
          No agent calls recorded
        </div>
      )}
      {report.agents
        .slice(0, full ? 50 : 4)
        .map(({ agent, total, resolved, active }) => (
          <div className="agent" key={agent}>
            <i className="agent-symbol" />
            <span>
              {agent}
              <small>AI assistant</small>
            </span>
            <span>
              {((100 * resolved) / total).toFixed(1)}%
              <small>Resolution rate</small>
            </span>
            <span>
              {total}
              <small>Calls received</small>
            </span>
            <span>
              {resolved}
              <small>Resolved</small>
            </span>
            <em>{active ? "Active" : "Idle"}</em>
          </div>
        ))}
    </div>
  );
}
function Conversation({ call, full = false }: { call?: Call; full?: boolean }) {
  return (
    <div className="messages">
      {!call?.transcript.length ? (
        <p>
          {call
            ? "Waiting for speech"
            : "The transcript will appear here when a call starts."}
        </p>
      ) : (
        call.transcript.slice(full ? 0 : -2).map(([name, line], i) => (
          <div className={name} key={i}>
            <b>{name === "agent" ? "✳" : call.caller.slice(0, 1)}</b>
            <p>{line}</p>
          </div>
        ))
      )}
    </div>
  );
}
export default function DashboardOverview() {
  const [panel, setPanel] = useState("");
  const [year, setYear] = useState(0);
  const [report, setReport] = useState<Report>();
  const [error, setError] = useState("");
  const [revision, refresh] = useState(0);
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const res = await fetch(
          "/api/calling?year=" + (year || new Date().getFullYear()),
          { signal: controller.signal, cache: "no-store" },
        );
        if (res.status === 401) {
          router.replace("/login");
          return;
        }
        if (!res.ok) throw Error();
        const data = await res.json();
        if (!controller.signal.aborted) {
          setReport(data);
          setError("");
        }
      } catch {
        if (!controller.signal.aborted)
          setError("Unable to refresh call data. Retrying…");
      }
    }
    load();
    const timer = setInterval(load, 10000);
    return () => {
      controller.abort();
      clearInterval(timer);
    };
  }, [year, router, revision]);
  function open(title: string) {
    setPanel(title);
    dialog.current?.showModal();
  }
  function expand(title: string) {
    return (
      <button
        className="square"
        aria-label={"Expand " + title}
        onClick={() => open(title)}
      >
        <ArrowUpRight size={18} />
      </button>
    );
  }
  if (!report)
    return (
      <div className="studio waiting" role="status">
        {error || "Loading your workspace…"}
      </div>
    );
  const call = report.active[0];
  const months = series(report);
  const fields = ["total", "resolved", "escalated"] as const;
  const totals = fields.map((key) =>
    months.reduce((a, row) => a + row[key], 0),
  );
  const monthly = (
    <Monthly
      report={report}
      year={year || new Date().getFullYear()}
      change={setYear}
    />
  );
  return (
    <div className="studio">
      <header className="mast">
        <Link className="wordmark" href="/">
          <Image
            src="/images/karya-saarthi-logo.png"
            alt=""
            width={44}
            height={44}
            unoptimized
          />
          <span>Karya Saarthi</span>
        </Link>
        <nav aria-label="Calling dashboard">
          {tabs.map((tab) => (
            <button
              key={tab}
              aria-current={tab === "Overview" ? "page" : undefined}
              onClick={() =>
                tab === "Overview" ? window.scrollTo({ top: 0 }) : open(tab)
              }
            >
              {tab}
            </button>
          ))}
        </nav>
        <div className="tools">
          <button
            aria-label="Notifications"
            onClick={() => open("Notifications")}
          >
            <Bell size={18} />
          </button>
          <button aria-label="Settings" onClick={() => open("Settings")}>
            <Settings size={18} />
          </button>
          <button aria-label="Workspace menu" onClick={() => open("Workspace")}>
            KS
          </button>
        </div>
      </header>
      {error && <p role="alert">{error}</p>}
      <main className="board" aria-label="Calling overview">
        <div className="analytics">
          <div className="stats">
            {metrics.map((name, i) => {
              const prev = Number(report.previous[fields[i]]);
              const delta = prev ? ((totals[i] - prev) / prev) * 100 : 0;
              return (
                <section
                  className="dc metric"
                  key={name}
                  title={
                    i === 0 ? "Share of calls resolved or escalated" : undefined
                  }
                >
                  <header>
                    <h2>{name}</h2>
                    {expand(name)}
                  </header>
                  <div>
                    <span>
                      <small
                        title={
                          "Compared with " +
                          ((year || new Date().getFullYear()) - 1)
                        }
                      >
                        {prev ? (
                          <>
                            <i className={delta < 0 ? "neg" : ""}>
                              {delta < 0 ? "▼" : "▲"}
                            </i>
                            {delta > 0 ? "+" : ""}
                            {delta.toFixed(1)}%
                          </>
                        ) : (
                          year || new Date().getFullYear()
                        )}
                      </small>
                      {totals[i].toLocaleString("en-US")}
                    </span>
                    <Mini
                      index={i}
                      values={months.map((row) =>
                        i === 0 ? row.resolved + row.escalated : row[fields[i]],
                      )}
                      total={totals[0]}
                    />
                  </div>
                </section>
              );
            })}
          </div>
          {monthly}
          <div className="bottom">
            <Performance report={report} />
            <section className="dc people">
              <header>
                <h2>Top AI Agents</h2>
                {expand("AI Agents")}
              </header>
              <Agents report={report} />
            </section>
          </div>
        </div>
        <aside>
          <Heatmap report={report} />
          <section className="dc ongoing">
            <header>
              <h2>Ongoing Call</h2>
              {expand("Live Calls")}
            </header>
            <Voice call={call} />
            <div className="caller">
              <small className={call ? "online" : ""}>
                ● <span>{call?.agent || "Standby"}</span>
              </small>
              <h2>{call ? "Talking with " + call.caller : "No active call"}</h2>
            </div>
            <div className="phases">
              {phases.map((p) => (
                <span key={p} data-active={call?.status === p.toLowerCase()}>
                  {p}
                </span>
              ))}
            </div>
            <Conversation call={call} />
          </section>
        </aside>
      </main>
      <dialog
        ref={dialog}
        aria-label={panel}
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current.close();
        }}
      >
        <div className="dialog-body">
          <header>
            <h2>{panel}</h2>
            <button
              aria-label="Close"
              className="square"
              onClick={() => dialog.current?.close()}
            >
              <X size={18} />
            </button>
          </header>
          {metrics.includes(panel) && (
            <>
              <strong>
                {totals[metrics.indexOf(panel)]} ·{" "}
                {year || new Date().getFullYear()}
              </strong>
              {monthly}
            </>
          )}
          {panel === "Analytics" && (
            <>
              {monthly}
              <Heatmap report={report} />
            </>
          )}
          {panel === "AI Agents" && <Agents report={report} full />}
          {["Live Calls", "Conversations", "Notifications"].includes(panel) &&
            (() => {
              const list =
                panel === "Live Calls"
                  ? report.active
                  : report.recent.filter(
                      (c) =>
                        panel !== "Notifications" || c.status === "escalated",
                    );
              return list.length ? (
                list.map((c, i) => (
                  <details key={i}>
                    <summary>
                      {c.agent} · {c.caller} · {c.status}
                    </summary>
                    <Conversation call={c} full />
                  </details>
                ))
              ) : (
                <p>
                  {panel === "Live Calls"
                    ? "No active calls"
                    : "No recent records"}
                </p>
              );
            })()}
          {panel === "Training" && (
            <>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const form = e.currentTarget;
                  const note = new FormData(form).get("note");
                  const res = await fetch("/api/calling", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ note }),
                  });
                  if (res.ok) {
                    form.reset();
                    refresh((n) => n + 1);
                  } else alert("Unable to save note");
                }}
              >
                <label>
                  Training notes
                  <textarea name="note" required maxLength={1000} />
                </label>
                <button>Save note</button>
              </form>
              {report.notes.map((n) => (
                <p key={n.id}>{n.note}</p>
              ))}
            </>
          )}
          {panel === "Settings" && (
            <div className="setting">
              Dashboard theme <ThemeToggle />
            </div>
          )}
          {["Settings", "Workspace"].includes(panel) && (
            <>
              {routes.map(([label, path]) => (
                <Link key={path} href={"/dashboard/" + path}>
                  {label} ↗
                </Link>
              ))}
              <button
                onClick={async () => {
                  await fetch("/api/calling/session", { method: "DELETE" });
                  location.replace("/login");
                }}
              >
                Sign out
              </button>
            </>
          )}
        </div>
      </dialog>
    </div>
  );
}
