import { workflows } from "./demo";
import { useState, type Dispatch, type SetStateAction } from "react";
import Papa from "papaparse";
import { FileUp, Download, PhoneCall } from "lucide-react";
import type { Report, Call } from "./data";

type Lead = { name: string; phone: string; identifier: string };
export type Campaign = {
  agent: string;
  leads: Lead[];
  start: number;
  id: string;
  goal: string;
  paused?: number;
  stopped?: number;
};
export type CampaignProps = {
  campaigns: Campaign[];
  setCampaigns: Dispatch<SetStateAction<Campaign[]>>;
  beat: number;
};
const length = 8;
function completed(c: Campaign, beat: number) {
  return (
    c.stopped ??
    Math.min(
      c.leads.length,
      Math.floor(((c.paused ?? beat) - c.start) / length),
    )
  );
}
export function withCampaigns(
  report: Report,
  campaigns: Campaign[],
  beat: number,
) {
  const active: Call[] = [],
    history: Call[] = [];
  for (const campaign of campaigns) {
    const workflow = workflows.find(
      (w) => w.agent === campaign.agent && w.goal === campaign.goal,
    );
    if (!workflow) continue;
    const done = completed(campaign, beat);
    const step = (beat - campaign.start) % length;
    const lines = workflow.lines;
    const call = (i: number, ended: boolean): Call => ({
      id: campaign.id + "-" + i,
      clip: workflow.clip,
      caller: campaign.leads[i].name,
      agent: campaign.agent,
      status: ended
        ? "resolved"
        : [
            "responding",
            "listening",
            "understanding",
            "responding",
            "listening",
            "responding",
            "listening",
            "responding",
          ][step],
      elapsed: ended ? length * 3 : step * 3,
      transcript: ended
        ? lines
        : lines.slice(0, [1, 2, 2, 3, 4, 5, 6, 7][step]),
    });
    if (
      campaign.paused === undefined &&
      campaign.stopped === undefined &&
      done < campaign.leads.length
    )
      active.push(call(done, false));
    for (let i = done - 1; i >= 0; i--) history.push(call(i, true));
  }
  return {
    ...report,
    active: [...active, ...report.active],
    recent: [...active, ...history, ...report.recent],
  };
}
function parse(text: string) {
  const { data, errors } = Papa.parse<string[]>(text, {
    delimiter: ",",
    skipEmptyLines: "greedy",
  });
  if (errors.length) throw Error("Check the quotes and commas in your CSV.");
  const headers =
    data.shift()?.map((h) => h.trim().toLowerCase().replace(/[ _-]/g, "")) ??
    [];
  const name = headers.findIndex((h) =>
    ["name", "fullname", "leadname", "username"].includes(h),
  );
  const phone = headers.findIndex((h) =>
    [
      "phone",
      "mobile",
      "number",
      "phonenumber",
      "mobilenumber",
      "userphonenumber",
    ].includes(h),
  );
  if (!data.length || data.length > 500)
    throw Error("Use a CSV with 1 to 500 leads.");
  return { data, headers, name, phone };
}
type Sheet = ReturnType<typeof parse>;
function review({ data, headers, name, phone }: Sheet) {
  const id = headers.findIndex((h) =>
    ["useridentifier", "hospitalid", "facilityid"].includes(h),
  );
  const seen = new Set<string>(),
    leads: Lead[] = [];
  let invalid = 0,
    duplicates = 0;
  for (const row of data) {
    const label = row[name]?.trim(),
      raw = row[phone]?.replace(/[\s()-]/g, "") ?? "";
    const number = /^[6-9]\d{9}$/.test(raw)
      ? "+91" + raw
      : /^91[6-9]\d{9}$/.test(raw)
        ? "+" + raw
        : raw;
    if (
      row.length !== headers.length ||
      !label ||
      label.length > 100 ||
      !/^\+[1-9]\d{7,14}$/.test(number)
    ) {
      invalid++;
      continue;
    }
    if (seen.has(number)) {
      duplicates++;
      continue;
    }
    seen.add(number);
    leads.push({
      name: label,
      phone: number,
      identifier: row[id]?.trim() || number.slice(1),
    });
  }
  return { leads, invalid, duplicates };
}
function download(c: Campaign, done: number) {
  const csv = Papa.unparse(
    c.leads.map((l, i) => ({
      ...l,
      agent: c.agent,
      goal: c.goal,
      result: i < done ? "Completed" : "Not called",
      mode: "Simulation",
    })),
    { escapeFormulae: true },
  );
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([csv], { type: "text/csv;charset=utf-8" }),
  );
  a.download = "calling-results.csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
export function CampaignPanel({
  agent,
  demo,
  campaigns,
  setCampaigns,
  beat,
  navigate,
}: CampaignProps & {
  agent: string;
  demo: boolean;
  navigate: (tab: string) => void;
}) {
  const options = workflows.filter((w) => w.agent === agent);
  const [goal, choose] = useState(options[0]?.goal ?? "");
  const [sheet, setSheet] = useState<Sheet>();
  const [fileName, setFile] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [fresh, create] = useState(false);
  const [filter, search] = useState("");
  const [excluded, exclude] = useState<string[]>([]);
  const current = campaigns.find((c) => c.agent === agent);
  const done = current ? completed(current, beat) : 0;
  const running =
    current && current.stopped === undefined && done < current.leads.length;
  const paused = current?.paused !== undefined;
  const mapped =
    sheet && sheet.name >= 0 && sheet.phone >= 0 && sheet.name !== sheet.phone;
  const batch = mapped ? review(sheet) : undefined;
  const selected =
    batch?.leads.filter((l) => !excluded.includes(l.phone)) ?? [];
  const stage = !fresh && current ? (running ? 2 : 3) : sheet ? 1 : 0;
  const step = current
    ? ((current.paused ?? beat) - current.start) % length
    : 0;
  const workflow = options.find(
    (w) => w.goal === (stage >= 2 ? current?.goal : goal),
  );
  async function exportCohort() {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/calling/eligibility", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          selected.map(({ identifier, phone }) => ({ identifier, phone })),
        ),
      });
      if (!res.ok) throw Error();
      const { eligible } = await res.json();
      const rows = selected
        .filter((_, i) => eligible[i] === true)
        .map((l) => ({
          user_identifier: l.identifier,
          user_name: l.name,
          user_phone_number: l.phone,
        }));
      if (rows.length) {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(
          new Blob(
            [
              Papa.unparse(rows, {
                escapeFormulae: /^[=\-@\t\r]|^\+(?![1-9]\d{7,14}$)/,
              }),
            ],
            { type: "text/csv;charset=utf-8" },
          ),
        );
        a.download = "sarvam-cohort.csv";
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      }
      setError(
        rows.length +
          " exported · " +
          (selected.length - rows.length) +
          " excluded by do-not-call preferences.",
      );
    } catch {
      setError("Could not verify do-not-call preferences. No CSV exported.");
    } finally {
      setBusy(false);
    }
  }
  function update(patch: Partial<Campaign>) {
    setCampaigns((all) =>
      all.map((c) => (c.id === current?.id ? { ...c, ...patch } : c)),
    );
  }
  const matches = (l: Lead) =>
    (l.name + " " + l.phone).toLowerCase().includes(filter.toLowerCase());
  return (
    <section className="dc import-panel">
      <header>
        <h2>
          {
            ["Import leads", "Review leads", "Calling queue", "Call results"][
              stage
            ]
          }
        </h2>
        {stage < 2 ? (
          <a
            download="saarthi-leads.csv"
            href="data:text/csv;charset=utf-8,name%2Cphone%2Cuser_identifier%0D%0A"
          >
            <Download size={15} />
            CSV template
          </a>
        ) : (
          <small>{current?.goal}</small>
        )}
      </header>
      <div className="campaign-steps">
        {["Import", "Review", "Calling", "Results"].map((s, i) => (
          <span
            key={s}
            aria-current={stage === i ? "step" : undefined}
            data-done={stage > i}
          >
            {i + 1} · {s}
          </span>
        ))}
      </div>
      {stage >= 2 && current ? (
        <div className="campaign-progress">
          <header>
            <strong>
              {running
                ? paused
                  ? "Queue paused"
                  : "Calling " + current.leads[done].name
                : current.stopped !== undefined
                  ? "Queue stopped"
                  : "All calls completed"}
            </strong>
            <span>
              {done} / {current.leads.length} complete
            </span>
          </header>
          <progress
            value={done + (running ? step / length : 0)}
            max={current.leads.length}
          />
          {running && workflow && (
            <div className="call-snippet" aria-live="polite">
              <small>
                {agent} · {step * 3}s ·{" "}
                {paused
                  ? "Paused"
                  : [
                      "Responding",
                      "Listening",
                      "Understanding",
                      "Responding",
                      "Listening",
                      "Responding",
                      "Listening",
                      "Responding",
                    ][step]}
              </small>
              <p>{workflow.lines[[0, 1, 1, 2, 3, 4, 5, 6][step]][1]}</p>
            </div>
          )}
          <header>
            {running ? (
              <>
                <button
                  className="action primary"
                  onClick={() =>
                    update(
                      paused
                        ? {
                            start: current.start + beat - current.paused!,
                            paused: undefined,
                          }
                        : { paused: beat },
                    )
                  }
                >
                  {paused ? "Resume" : "Pause"}
                </button>
                <button
                  className="action"
                  onClick={() => update({ stopped: done })}
                >
                  Stop queue
                </button>
              </>
            ) : (
              <>
                <button
                  className="action primary"
                  onClick={() => download(current, done)}
                >
                  <Download size={16} />
                  Results CSV
                </button>
                <button
                  className="action"
                  onClick={() => {
                    create(true);
                    search("");
                  }}
                >
                  New import
                </button>
              </>
            )}
            <button
              className="action"
              onClick={() =>
                navigate(running && !paused ? "Live Calls" : "Conversations")
              }
            >
              {running && !paused ? "View live calls" : "View conversations"}
            </button>
          </header>
          <input
            type="search"
            aria-label="Search queue"
            placeholder="Find a lead"
            value={filter}
            onChange={(e) => search(e.target.value)}
          />
          <div className="lead-preview">
            {current.leads.map(
              (l, i) =>
                matches(l) && (
                  <header key={l.phone} data-active={running && i === done}>
                    <span>
                      {l.name}
                      <small>{l.phone}</small>
                    </span>
                    <span>
                      {i < done
                        ? "Completed"
                        : !running
                          ? "Not called"
                          : i === done
                            ? paused
                              ? "Paused"
                              : "On call"
                            : "Queued"}
                    </span>
                  </header>
                ),
            )}
          </div>
        </div>
      ) : (
        <>
          <label className="csv-drop">
            <FileUp size={24} />
            <strong>
              {busy
                ? "Reading CSV…"
                : sheet
                  ? fileName + " · Replace CSV"
                  : "Choose CSV file"}
            </strong>
            <small>Name and phone · up to 500 leads</small>
            <input
              type="file"
              disabled={busy}
              accept=".csv,text/csv"
              aria-label="Import leads CSV"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (!file) return;
                setBusy(true);
                setSheet(undefined);
                setError("");
                exclude([]);
                search("");
                try {
                  if (
                    !file.name.toLowerCase().endsWith(".csv") ||
                    file.size > 1024 * 1024
                  )
                    throw Error("Choose a CSV file up to 1 MB.");
                  setSheet(parse(await file.text()));
                  setFile(file.name);
                } catch (e) {
                  setError(
                    e instanceof Error ? e.message : "Unable to read CSV.",
                  );
                } finally {
                  setBusy(false);
                }
              }}
            />
          </label>
          {error && <p role="alert">{error}</p>}
          {sheet && (
            <div className="column-map">
              {(["name", "phone"] as const).map((k) => (
                <label key={k}>
                  {k === "name" ? "Name column" : "Phone column"}
                  <select
                    value={sheet[k]}
                    onChange={(e) => {
                      setSheet({ ...sheet, [k]: +e.target.value });
                      exclude([]);
                    }}
                  >
                    <option value={-1}>Select column</option>
                    {sheet.headers.map((h, i) => (
                      <option key={i} value={i}>
                        {h} ({i + 1})
                      </option>
                    ))}
                  </select>
                </label>
              ))}
            </div>
          )}
          {sheet && !mapped && (
            <p>Choose two different columns for name and phone.</p>
          )}
          {batch && (
            <>
              <strong role="status">
                {selected.length} ready · {batch.duplicates} duplicate ·{" "}
                {batch.invalid} invalid
              </strong>
              <small>
                Indian mobile numbers use +91. Include the country code for
                other numbers.
              </small>
              <div className="lead-preview">
                {batch.leads.map((l) => (
                  <label key={l.phone}>
                    <input
                      type="checkbox"
                      checked={!excluded.includes(l.phone)}
                      onChange={(e) =>
                        exclude(
                          e.target.checked
                            ? excluded.filter((p) => p !== l.phone)
                            : [...excluded, l.phone],
                        )
                      }
                    />
                    {l.name}
                    <small>{l.phone}</small>
                  </label>
                ))}
              </div>
            </>
          )}
          {options.length > 0 && (
            <label className="goal">
              Call goal
              <select value={goal} onChange={(e) => choose(e.target.value)}>
                {options.map((w) => (
                  <option key={w.goal}>{w.goal}</option>
                ))}
              </select>
            </label>
          )}
          <header>
            <small>{agent}</small>
            {!demo ? (
              <button
                className="action primary"
                disabled={!selected.length || busy}
                onClick={exportCohort}
              >
                <Download size={16} />
                Export cohort CSV
              </button>
            ) : (
              <button
                className="action primary"
                disabled={!demo || !selected.length || busy || !workflow}
                onClick={() => {
                  if (!demo || !selected.length) return;
                  setCampaigns((all) => [
                    {
                      agent,
                      goal,
                      leads: selected,
                      start: beat,
                      id: crypto.randomUUID(),
                    },
                    ...all,
                  ]);
                  setSheet(undefined);
                  create(false);
                }}
              >
                <PhoneCall size={16} />
                Start calling
              </button>
            )}
          </header>
        </>
      )}
      <small>
        {demo
          ? "Simulation only · no numbers dialed. Refreshing clears this session’s queues."
          : "Export checks received do-not-call flags. Upload the cohort in Sarvam to schedule calls."}
      </small>
    </section>
  );
}
