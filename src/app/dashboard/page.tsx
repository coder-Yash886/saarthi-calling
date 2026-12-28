"use client";

import Link from "next/link";
import Image from "next/image";
import { useRef, useState } from "react";
import { ArrowUpRight, Bell, Settings, X } from "lucide-react";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Heatmap, Performance, Mini, Monthly } from "./charts";
import "./overview.css";

import { Workspace } from "./workspace";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { series, type Report } from "./data";
import { preview } from "./demo";
const metrics = ["Incoming Calls", "AI Handled Call", "Human Escalated"];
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
import { Voice, Conversation } from "./voice";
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
        .map(({ agent, total, resolved, active, role }) => (
          <div className="agent" key={agent}>
            <i className="agent-symbol" />
            <span>
              {agent}
              <small>{role ?? "AI assistant"}</small>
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
            <em data-idle={!active}>{active ? "Active" : "Inactive"}</em>
          </div>
        ))}
    </div>
  );
}
export default function DashboardOverview() {
  const [tab, setTab] = useState("Overview");
  useEffect(() => {
    function sync() {
      const key = location.hash.slice(1);
      setTab(tabs.find((t) => slug(t) === key) ?? "Overview");
    }
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  function slug(t: string) {
    return t.toLowerCase().replaceAll(" ", "-");
  }
  function navigate(t: string) {
    location.hash = slug(t);
    setTab(t);
    window.scrollTo({ top: 0 });
  }
  const [panel, setPanel] = useState("");
  const [year, setYear] = useState(0);
  const [mode, setMode] = useState("auto");
  const [live, setReport] = useState<Report>();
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
    if (tabs.includes(title)) return navigate(title);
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
  if (!live)
    return (
      <div className="studio waiting" role="status">
        {error || "Loading your workspace…"}
      </div>
    );
  const showDemo = mode === "demo" || (mode === "auto" && !live.hasCalls);
  const report = showDemo ? preview(year || new Date().getFullYear()) : live;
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
          <span>
            Karya Saarthi
            {showDemo && <small className="demo-mark">Demo data</small>}
          </span>
        </Link>
        <nav aria-label="Calling dashboard">
          {tabs.map((name) => (
            <button
              key={name}
              aria-current={tab === name ? "page" : undefined}
              onClick={() => navigate(name)}
            >
              {name}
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
      {tab !== "Overview" ? (
        <Workspace
          key={tab + showDemo}
          tab={tab}
          report={report}
          year={year || new Date().getFullYear()}
          monthly={monthly}
          navigate={navigate}
          refresh={() => refresh((n) => n + 1)}
        />
      ) : (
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
                      i === 0 && !showDemo
                        ? "Share of calls resolved or escalated"
                        : undefined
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
                        demo={showDemo}
                        values={months.map((row) =>
                          i === 0
                            ? row.resolved + row.escalated
                            : row[fields[i]],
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
                <h2>
                  {call ? `Talking with “${call.caller}”` : "No active call"}
                </h2>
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
      )}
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
          {panel === "Notifications" && (
            <>
              {report.recent.some((c) => c.status === "escalated") ? (
                report.recent
                  .filter((c) => c.status === "escalated")
                  .map((c) => (
                    <details key={c.id}>
                      <summary>
                        {c.caller} · Escalated by {c.agent}
                      </summary>
                      <Conversation call={c} full />
                    </details>
                  ))
              ) : (
                <p>No recent escalations</p>
              )}
            </>
          )}
          {panel === "Settings" && (
            <div className="setting">
              Dashboard theme <ThemeToggle />
            </div>
          )}
          {panel === "Settings" && (
            <label className="setting">
              Data source
              <select value={mode} onChange={(e) => setMode(e.target.value)}>
                <option value="auto">Automatic</option>
                <option value="demo">Demo data</option>
                <option value="live">MySQL only</option>
              </select>
            </label>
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
