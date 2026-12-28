import { CampaignPanel, type CampaignProps } from "./campaign";
import { Playback, Rates } from "./tools";
import { useEffect, useState, type ReactNode } from "react";
import { Download, Search, ArrowUpRight, Play, Square } from "lucide-react";
import { Heatmap, Performance } from "./charts";
import { series, type Report, type Call } from "./data";
import { Conversation, Voice } from "./voice";

function save(file: string, data: string) {
  const url = URL.createObjectURL(
    new Blob([data], { type: "text/plain;charset=utf-8" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = file;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function searchBox(query: string, set: (q: string) => void, hint: string) {
  return (
    <label className="finder">
      <Search size={16} />
      <input
        type="search"
        aria-label={hint}
        placeholder={hint}
        value={query}
        onChange={(e) => set(e.target.value)}
      />
    </label>
  );
}
function transcript(call: Call) {
  return call.transcript
    .map(
      ([speaker, line]) =>
        (speaker === "agent" ? call.agent : call.caller) + " — " + line,
    )
    .join("\n");
}
type Props = CampaignProps & {
  report: Report;
  tab: string;
  year: number;
  monthly: ReactNode;
  navigate: (tab: string) => void;
  refresh: () => void;
};
export function Workspace(props: Props) {
  const { tab, report, year, monthly } = props;
  const [playbackId, restart] = useState(0);
  const [query, setQuery] = useState("");
  const [selected, select] = useState("");
  const [filter, setFilter] = useState("All");
  const [month, setMonth] = useState(0);
  const matches = (text: string) =>
    text.toLowerCase().includes(query.trim().toLowerCase());
  const rows = series(report);
  const live = tab === "Live Calls";
  const calls = live ? report.active : report.recent;
  const visible = calls.filter(
    (c) =>
      (filter === "All" || c.status === filter) &&
      matches(
        [
          c.caller,
          c.agent,
          c.details?.facilityId,
          c.details?.phone,
          c.details?.summary,
          c.details?.outcome,
          transcript(c),
        ].join(" "),
      ),
  );
  const current = visible.find((c) => c.id === selected) ?? visible[0];
  const agents = report.agents.filter(
    (a) =>
      matches(a.agent + " " + (a.role ?? "")) &&
      (filter === "All" || (filter === "Active") === !!a.active),
  );
  const agent = agents.find((a) => a.agent === selected) ?? agents[0];
  return (
    <main className="work">
      <header>
        <h1>{tab}</h1>
        {tab === "Analytics" ? (
          <button
            className="action"
            onClick={() =>
              save(
                "calls-" + year + ".csv",
                [
                  "Month,Total,Resolved,Escalated",
                  ...rows
                    .filter((_, i) => !month || month === i + 1)
                    .map((r) =>
                      [r.month, r.total, r.resolved, r.escalated].join(","),
                    ),
                ].join("\n"),
              )
            }
          >
            <Download size={16} />
            Export CSV
          </button>
        ) : tab === "Training" ? (
          <span>Coaching notes</span>
        ) : (
          <span>
            {live || tab === "Conversations"
              ? calls.length +
                " " +
                (live ? "calls" : "conversations") +
                (report.demo ? " · Simulation" : "")
              : year}
          </span>
        )}
      </header>
      {tab === "Analytics" ? (
        <div className="work-grid reports">
          <div>
            {monthly}
            <section className="dc">
              <header>
                <h2>Monthly breakdown</h2>
                <select
                  aria-label="Filter by month"
                  value={month}
                  onChange={(e) => setMonth(+e.target.value)}
                >
                  <option value={0}>All months</option>
                  {rows.map((r, i) => (
                    <option key={r.month} value={i + 1}>
                      {r.month}
                    </option>
                  ))}
                </select>
              </header>
              <table>
                <thead>
                  <tr>
                    <th>Month</th>
                    <th>Calls</th>
                    <th>Resolved</th>
                    <th>Escalated</th>
                  </tr>
                </thead>
                <tbody>
                  {rows
                    .filter((_, i) => !month || i + 1 === month)
                    .map((r) => (
                      <tr key={r.month}>
                        <td>{r.month}</td>
                        <td>{r.total}</td>
                        <td>{r.resolved}</td>
                        <td>{r.escalated}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </section>
          </div>
          <div>
            <Heatmap report={report} />
            <Performance report={report} />
            <section className="dc">
              <h2>Resolution by agent</h2>
              <Rates agents={report.agents} />
            </section>
          </div>
        </div>
      ) : tab === "Training" ? (
        <Training {...props} />
      ) : tab === "Saarthi Agents" ? (
        <div className="work-grid">
          <section className="dc">
            <header>
              {searchBox(query, setQuery, "Search agents")}
              <select
                aria-label="Agent status"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
              >
                {["All", "Active", "Inactive"].map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </header>
            {agents.map((a) => (
              <button
                className="record"
                key={a.agent}
                aria-pressed={agent === a}
                onClick={() => select(a.agent)}
              >
                <i className="agent-symbol" />
                <span>
                  {a.agent}
                  <small>{a.role ?? "AI assistant"}</small>
                </span>
                <em>{a.active ? "Active" : "Inactive"}</em>
              </button>
            ))}
            {!agents.length && <p>No matching agents</p>}
          </section>
          {agent && (
            <div>
              <section className="dc">
                <header>
                  <h2>{agent.agent}</h2>
                  <button
                    className="action"
                    onClick={() => props.navigate("Training")}
                  >
                    Training <ArrowUpRight size={15} />
                  </button>
                </header>
                <div className="numbers">
                  {[
                    ["Received", agent.total],
                    ["Resolved", agent.resolved],
                    ["Escalated", agent.escalated],
                  ].map(([label, value]) => (
                    <span key={label}>
                      {label}
                      <strong>{value}</strong>
                    </span>
                  ))}
                </div>
                <Rates agents={[agent]} />
                <small>
                  {agent.role} ·{" "}
                  {report.active.filter((c) => c.agent === agent.agent).length}{" "}
                  ongoing ·{" "}
                  {Math.max(0, agent.total - agent.resolved - agent.escalated)}{" "}
                  other outcomes
                </small>
              </section>
              <CampaignPanel
                key={agent.agent}
                {...props}
                agent={agent.agent}
                demo={!!report.demo}
              />
            </div>
          )}
        </div>
      ) : (
        <div className="work-grid call-grid">
          <section className="dc queue">
            <header>
              {searchBox(query, setQuery, "Search calls or transcripts")}
              <select
                aria-label="Filter calls"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
              >
                {["All", ...new Set(calls.map((c) => c.status))].map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </header>
            <div className="call-list">
              {visible.map((c) => (
                <button
                  key={c.id}
                  className="record"
                  aria-pressed={current === c}
                  onClick={() => {
                    restart((n) => n + 1);
                    select(c.id);
                    if (window.innerWidth <= 980)
                      document
                        .querySelector(".call-grid > section:last-child")
                        ?.scrollIntoView({ block: "start" });
                  }}
                >
                  <b>{c.caller[0]}</b>
                  <span>
                    {c.caller}
                    <small>{c.agent}</small>
                  </span>
                  <em>
                    {report.active.some((a) => a.id === c.id) && (
                      <span className="equalizer" aria-label="Ongoing">
                        {[0, 1, 2, 3, 4].map((n) => (
                          <i
                            key={n}
                            style={{ animationDelay: -n * 0.31 + "s" }}
                          />
                        ))}
                      </span>
                    )}
                    {c.status}
                  </em>
                </button>
              ))}
            </div>
            {!visible.length && (
              <p>
                {calls.length
                  ? "No matching calls"
                  : live
                    ? "No active calls"
                    : "No conversations yet"}
              </p>
            )}
          </section>
          {current && (
            <section className={live ? "dc ongoing monitor" : "dc history"}>
              <header>
                <h2>{current.caller}</h2>
                <button
                  className="action"
                  onClick={() => save("conversation.txt", transcript(current))}
                >
                  <Download size={16} />
                  Transcript
                </button>
              </header>
              {report.active.some((c) => c.id === current.id) && (
                <Voice call={current} />
              )}
              <h3>
                {current.agent} · {current.status}
              </h3>
              {current.details && <Outcome details={current.details} />}
              {current.details && !current.transcript.length ? (
                <p>Transcript unavailable for this attempt.</p>
              ) : (
                <Conversation call={current} full />
              )}
              <Playback
                demo={!!report.demo}
                key={playbackId + ":" + query + ":" + filter}
                calls={visible}
                current={current}
                select={select}
              />
            </section>
          )}
        </div>
      )}
    </main>
  );
}
function Training({ report, refresh }: Props) {
  const [note, setNote] = useState("");
  const [scenario, setScenario] = useState("");
  const example = report.recent.find((c) => c.id === scenario);
  const [saved, setSaved] = useState<Report["notes"]>(() => {
    try {
      return JSON.parse(sessionStorage.getItem("ks-demo-notes") || "[]");
    } catch {
      return [];
    }
  });
  useEffect(
    () => () => {
      window.speechSynthesis?.cancel();
    },
    [],
  );
  const [feedback, setFeedback] = useState("");
  const [busy, setBusy] = useState(false);
  const [playing, setPlaying] = useState(false);
  const notes = report.demo ? [...saved, ...report.notes] : report.notes;
  function listen() {
    if (!("speechSynthesis" in window)) {
      setFeedback("Voice preview is unavailable in this browser.");
      return;
    }
    if (playing) {
      speechSynthesis.cancel();
      setPlaying(false);
      return;
    }
    const voice = new SpeechSynthesisUtterance(note);
    voice.lang = "en-IN";
    voice.onend = () => setPlaying(false);
    voice.onerror = (e) => {
      setPlaying(false);
      if (e.error !== "canceled" && e.error !== "interrupted")
        setFeedback(
          "Voice preview failed. Check your browser’s speech settings.",
        );
    };
    setPlaying(true);
    speechSynthesis.speak(voice);
  }
  return (
    <div className="work-grid">
      <section className="dc">
        <h2>Response practice</h2>
        <p>
          Draft an answer and listen to it using your browser’s voice. Saved
          notes are for team review.
        </p>
        <select
          aria-label="Practice conversation"
          value={scenario}
          onChange={(e) => setScenario(e.target.value)}
        >
          <option value="">Choose a customer question</option>
          {report.recent
            .filter((c) =>
              c.transcript.some(([speaker]) => speaker === "caller"),
            )
            .map((c) => (
              <option key={c.id} value={c.id}>
                {c.caller} · {c.agent}
              </option>
            ))}
        </select>
        {example && (
          <blockquote>
            {
              example.transcript
                .filter(([speaker]) => speaker === "caller")
                .at(-1)?.[1]
            }
          </blockquote>
        )}
        <textarea
          aria-label="Response draft"
          maxLength={1000}
          rows={7}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="How should the agent respond?"
        />
        <header>
          <button
            disabled={!note.trim() && !playing}
            onClick={listen}
            className="action"
          >
            {playing ? <Square size={14} /> : <Play size={14} />}
            {playing ? "Stop" : "Listen"}
          </button>
          <button
            className="action primary"
            disabled={busy || !note.trim()}
            onClick={async () => {
              setBusy(true);
              try {
                if (report.demo) {
                  const next = [
                    { id: Date.now(), note: note.trim() },
                    ...saved,
                  ];
                  sessionStorage.setItem("ks-demo-notes", JSON.stringify(next));
                  setSaved(next);
                  setFeedback("Saved for this demo session.");
                } else {
                  const res = await fetch("/api/calling", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ note }),
                  });
                  if (!res.ok) throw Error();
                  refresh();
                  setFeedback("Note saved.");
                }
                setNote("");
              } catch {
                setFeedback("Unable to save. Try again.");
              } finally {
                setBusy(false);
              }
            }}
          >
            {busy ? "Saving…" : "Save note"}
          </button>
        </header>
        <p role="status">{feedback}</p>
      </section>
      <section className="dc">
        <h2>Training library</h2>
        {!notes.length && <p>No notes saved yet.</p>}
        {notes.map((n) => (
          <button className="record" key={n.id} onClick={() => setNote(n.note)}>
            {n.note}
            <ArrowUpRight size={16} />
          </button>
        ))}
      </section>
    </div>
  );
}

function Outcome({ details: d }: { details: NonNullable<Call["details"]> }) {
  return (
    <section className="outcome">
      <header>
        <strong>
          {d.dnd
            ? "Do not call"
            : (d.outcome || d.connectivity || "Call details").replaceAll(
                "_",
                " ",
              )}
        </strong>
        <small>
          {d.direction} · v{d.version} · {d.duration}s
        </small>
      </header>
      <p>
        {[d.facilityId, d.phone, "Attempt " + (d.retry + 1)]
          .filter(Boolean)
          .join(" · ")}
      </p>
      {d.summary && <p>{d.summary}</p>}
      {d.callback && !d.dnd && <strong>Callback · {d.callback}</strong>}
      {d.failure && <p>{d.failure}</p>}
      {d.nextAction && !d.dnd && (
        <p>Next action · {d.nextAction.replaceAll("_", " ")}</p>
      )}
      {d.recording && (
        <a href={d.recording} target="_blank" rel="noreferrer">
          Open recording ↗
        </a>
      )}
    </section>
  );
}
