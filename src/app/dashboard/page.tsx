"use client";

import Link from "next/link";
import Image from "next/image";
import { useRef, useState } from "react";
import { ArrowUpRight, Bell, ChevronDown, Settings, X } from "lucide-react";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Heatmap, Performance, Mini, Monthly } from "./charts";
import "./overview.css";

import { motion, useReducedMotion } from "framer-motion";
import { Profile, initials } from "./profile";
import { Operations, modules } from "./operations";
import { Workspace } from "./workspace";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { series, type Report } from "./data";
import { type Campaign, withCampaigns } from "./campaign";
import { preview } from "./demo";

const tabs = [
  "Overview",
  "Analytics",
  "Live Calls",
  "Saarthi Agents",
  "Conversations",
  "Manage",
];
const managedTabs = [...modules, "Training"];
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
  const reduced = useReducedMotion();
  const [photo, setPhoto] = useState("");
  const [alias, setAlias] = useState("");
  const [tab, setTab] = useState("Overview");
  const managing = managedTabs.includes(tab);
  const activeTab = managing ? "Manage" : tab;
  useEffect(() => {
    function sync() {
      const key = location.hash
        .slice(1)
        .replace(/^ai-agents$/, "saarthi-agents")
        .replace(/^manage$/, "leads");
      setTab(
        [...tabs, ...managedTabs, "Profile"].find((t) => slug(t) === key) ??
          "Overview",
      );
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
    setTab(t === "Manage" ? "Leads" : t);
    window.scrollTo({ top: 0 });
  }
  const manageMenu = useRef<HTMLElement>(null);
  const manageButton = useRef<HTMLButtonElement>(null);
  function positionMenu() {
    const menu = manageMenu.current;
    const button = manageButton.current;
    if (!menu || !button) return;
    const rect = button.getBoundingClientRect();
    menu.style.top = rect.bottom + 8 + "px";
    menu.style.right = Math.max(12, window.innerWidth - rect.right) + "px";
    menu.style.maxHeight = Math.max(100, window.innerHeight - rect.bottom - 24) + "px";
  }
  useEffect(() => {
    window.addEventListener("resize", positionMenu);
    return () => window.removeEventListener("resize", positionMenu);
  }, []);
  const navigation = useRef<HTMLElement>(null);
  useEffect(() => {
    const nav = navigation.current;
    const active = nav?.querySelector<HTMLElement>("[aria-current]");
    if (nav && active && nav.scrollWidth > nav.clientWidth) {
      nav.scrollTo({
        left: active.offsetLeft - (nav.clientWidth - active.offsetWidth) / 2,
        behavior: reduced ? "instant" : "smooth",
      });
    }
  }, [tab, reduced]);
  const [panel, setPanel] = useState("");
  const [year, setYear] = useState(0);
  const [mode, setMode] = useState("live");
  const [live, setReport] = useState<Report>();
  const [error, setError] = useState("");
  const [revision, refresh] = useState(0);
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const controller = new AbortController();
    let pending = false;
    async function load() {
      if (pending) return;
      pending = true;
      try {
        const res = await fetch(
          "/api/calling?year=" + (year || new Date().getFullYear()),
          {
            signal: AbortSignal.any([
              controller.signal,
              AbortSignal.timeout(15000),
            ]),
            cache: "no-store",
          },
        );
        if (res.status === 401) {
          router.replace("/login");
          return;
        }
        if (!res.ok) throw Error();
        const data = await res.json();
        if (!controller.signal.aborted) {
          setReport(data);
          try {
            setPhoto(
              localStorage.getItem("ks-photo:" + data.account.email) ??
                data.account.photo ??
                "",
            );
            setAlias(
              localStorage.getItem("ks-profile:" + data.account.email) ?? "",
            );
          } catch {}
          setError("");
        }
      } catch {
        if (!controller.signal.aborted)
          setError("Unable to refresh call data. Retrying…");
      } finally {
        pending = false;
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
    if (tabs.includes(title) || managedTabs.includes(title)) return navigate(title);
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
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [beat, advance] = useState(0);
  const simulating =
    mode === "demo" || (mode === "auto" && live && !live.hasCalls);
  useEffect(() => {
    if (!simulating) return;
    const timer = setInterval(() => advance((n) => n + 1), 3000);
    return () => clearInterval(timer);
  }, [simulating]);
  if (!live)
    return (
      <div className="studio waiting" role="status">
        <div className="workspace-orbit" aria-hidden="true">
          <Image
            src="/images/karya-saarthi-logo.png"
            width={64}
            height={64}
            alt=""
            unoptimized
          />
        </div>
        <strong>{error || "Loading your workspace…"}</strong>
        {error ? (
          <button
            onClick={() => {
              setError("");
              refresh((n) => n + 1);
            }}
          >
            Retry now
          </button>
        ) : (
          <div className="workspace-wave" aria-hidden="true">
            {[6, 11, 18, 12, 25, 15, 9, 20, 12, 7, 14, 8, 5].map(
              (height, i) => (
                <i
                  key={i}
                  style={{ height, animationDelay: i * -0.09 + "s" }}
                />
              ),
            )}
          </div>
        )}
      </div>
    );
  const account = live.account ?? { name: "Karya Saarthi", email: "" };
  const name = alias || account.name;
  const showDemo = mode === "demo" || (mode === "auto" && !live.hasCalls);
  const report = showDemo
    ? withCampaigns(
        preview(year || new Date().getFullYear(), beat),
        campaigns,
        beat,
      )
    : live;
  const metrics = [
    showDemo ? "Incoming Calls" : "Call attempts",
    "AI Handled Call",
    "Human Escalated",
  ];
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
            <small className="demo-mark">Your Trusted Work Companion</small>
          </span>
        </Link>
        <nav ref={navigation} aria-label="Calling dashboard" onScroll={() => { if (manageMenu.current?.matches(":popover-open")) positionMenu(); }}>
          {tabs.map((name) => (
            <button
              key={name}
              aria-current={activeTab === name ? "page" : undefined}
              ref={name === "Manage" ? manageButton : undefined}
              popoverTarget={name === "Manage" ? "manage-menu" : undefined}
              onClick={name === "Manage" ? positionMenu : () => navigate(name)}
            >
              {activeTab === name && (
                <motion.span
                  aria-hidden="true"
                  className="nav-highlight"
                  layoutId="dashboard-active"
                  initial={false}
                  transition={{
                    duration: reduced ? 0 : 0.28,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                />
              )}
              <span>{name}</span>
              {name === "Manage" && <ChevronDown size={15} aria-hidden="true" className="inline-block ml-1" />}
            </button>
          ))}
        </nav>
        <div className="tools">
          <ThemeToggle className="mast-theme" />
          <button
            aria-label="Notifications"
            onClick={() => open("Notifications")}
          >
            <Bell size={18} />
          </button>
          <button aria-label="Settings" onClick={() => open("Settings")}>
            <Settings size={18} />
          </button>
          <button
            className="profile-tab"
            aria-label="Profile"
            title="Profile"
            aria-current={tab === "Profile" ? "page" : undefined}
            onClick={() => navigate("Profile")}
          >
            <span
              style={
                photo ? { backgroundImage: "url(" + photo + ")" } : undefined
              }
            >
              {!photo && initials(name)}
            </span>
            <span>Profile</span>
          </button>
        </div>
      </header>
      <nav id="manage-menu" popover="auto" ref={manageMenu} aria-label="Manage workspace">
        {managedTabs.map((item) => (
          <button
            key={item}
            aria-current={tab === item ? "page" : undefined}
            onClick={() => {
              manageMenu.current?.hidePopover();
              manageButton.current?.focus({ preventScroll: true });
              navigate(item);
            }}
          >
            {item}
            {item === "Follow-ups" && !!live.due && ` · ${live.due} due`}
          </button>
        ))}
      </nav>
      {error && <p role="alert">{error}</p>}
      {(modules.includes(tab) || tab === "Analytics") && (
        <Operations
          key={tab}
          tab={tab}
          year={year || new Date().getFullYear()}
          report={report}
          refresh={() => refresh((n) => n + 1)}
        />
      )}
      {showDemo && (
        <div
          role="status"
          style={{
            margin: "0 auto 12px",
            maxWidth: 1280,
            padding: "8px 14px",
            borderRadius: 10,
            background: "rgba(245, 158, 11, 0.14)",
            border: "1px solid rgba(245, 158, 11, 0.45)",
            fontSize: 13,
            fontWeight: 600,
          }}
        >
          Simulation Preview — Sample Data Only. Switch Data Source to MySQL only in Settings to view live workspace metrics.
        </div>
      )}
      {modules.includes(tab) ? null : tab === "Profile" ? (
        <Profile
          photo={photo}
          updatePhoto={setPhoto}
          account={account}
          name={name}
          update={setAlias}
          settings={() => open("Settings")}
        />
      ) : tab !== "Overview" ? (
        <Workspace
          key={tab + showDemo}
          campaigns={campaigns}
          beat={beat}
          setCampaigns={setCampaigns}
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
                  <h2>Saarthi Agents</h2>
                  {expand("Saarthi Agents")}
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
                {showDemo && <small className="sim">Simulation</small>}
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
              {!!live.due && (
                <button
                  onClick={() => {
                    dialog.current?.close();
                    navigate("Follow-ups");
                  }}
                >
                  {live.due} pending follow-ups due now
                </button>
              )}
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
                <option value="demo">Simulation</option>
                <option value="live">MySQL only</option>
              </select>
            </label>
          )}
          {panel === "Settings" && (
            <>
              {routes.map(([label, path]) => (
                <Link key={path} href={"/dashboard/" + path}>
                  {label} ↗
                </Link>
              ))}
              <button
                onClick={async () => {
                  try {
                    const r = await fetch("/api/calling/session", { method: "DELETE" });
                    if (!r.ok) throw Error();
                    sessionStorage.removeItem("ks-demo-notes");
                    location.replace("/login");
                  } catch {
                    location.replace("/login");
                  }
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
