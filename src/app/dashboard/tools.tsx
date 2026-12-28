import { useState, useEffect, useRef } from "react";
import { Play, Square, ListMusic, FlaskConical } from "lucide-react";
import type { Call, Report } from "./data";
export function Playback({
  demo,
  calls,
  current,
  select,
}: {
  demo: boolean;
  calls: Call[];
  current: Call;
  select: (id: string) => void;
}) {
  const [playing, set] = useState("");
  const [notice, message] = useState("");
  const audio = useRef<HTMLAudioElement | null>(null);
  const generation = useRef(0);
  useEffect(() => {
    const player = new Audio();
    audio.current = player;
    const token = generation;
    return () => {
      token.current++;
      player.pause();
      player.removeAttribute("src");
      window.speechSynthesis?.cancel();
    };
  }, []);
  function play(all: boolean) {
    if (!demo && !window.speechSynthesis) {
      message("Speech is unavailable in this browser.");
      return;
    }
    const token = ++generation.current;
    audio.current?.pause();
    window.speechSynthesis?.cancel();
    message("");
    if (playing) {
      set("");
      return;
    }
    const lines = (all ? calls : [current]).flatMap((c) =>
      c.transcript.map(([speaker, line], index) => ({
        index,
        id: c.id,
        speaker,
        line,
        caller: c.caller,
      })),
    );
    if (!lines.length) {
      message("No speech to play yet.");
      return;
    }
    set(all ? "all" : "one");
    function next(i: number) {
      if (token !== generation.current) return;
      const item = lines[i];
      if (!item) {
        set("");
        message("");
        return;
      }
      select(item.id);
      message(
        item.caller +
          " · " +
          item.speaker +
          " · " +
          (i + 1) +
          " / " +
          lines.length,
      );
      function unavailable() {
        if (token === generation.current) {
          set("");
          message("Unable to play audio. Check your browser settings.");
        }
      }
      function fallback() {
        if (token !== generation.current) return;
        if (!demo || !audio.current) {
          unavailable();
          return;
        }
        const player = audio.current;
        const key =
          ({ 0: "intro", 5: "thanks", 6: "closing" } as Record<number, string>)[
            item.index
          ] ?? item.id + "-" + item.index;
        player.src = "/call-preview/" + key + ".mp3";
        player.onended = () => next(i + 1);
        player.play().catch(unavailable);
      }
      if (
        !window.speechSynthesis ||
        (!speechSynthesis.getVoices().length && demo)
      ) {
        fallback();
        return;
      }
      const u = new SpeechSynthesisUtterance(item.line);
      u.lang = "en-IN";
      u.pitch = item.speaker === "caller" ? 0.91 : 1.12;
      u.onend = () => next(i + 1);
      u.onerror = fallback;
      speechSynthesis.speak(u);
    }
    next(0);
  }
  return (
    <div className="playback">
      <button className="action primary" onClick={() => play(false)}>
        {playing ? <Square size={14} /> : <Play size={14} />}
        {playing ? "Stop" : "Listen"}
      </button>
      {!playing && (
        <button className="action" onClick={() => play(true)}>
          <ListMusic size={16} />
          Play all ({calls.length})
        </button>
      )}
      <small role="status">
        {notice || "Synthesized voice · transcript playback"}
      </small>
    </div>
  );
}
type Agent = Report["agents"][number];
export function Rates({ agents }: { agents: Agent[] }) {
  return (
    <div className="rates">
      {agents.map((a) => {
        const pct = a.total ? (100 * a.resolved) / a.total : 0;
        return (
          <div key={a.agent}>
            <header>
              <span>{agents.length === 1 ? "Resolution rate" : a.agent}</span>
              <strong>{pct.toFixed(1)}%</strong>
            </header>
            <div>
              <i style={{ width: pct + "%" }} />
            </div>
          </div>
        );
      })}
      {!agents.length && <p>No calls recorded yet.</p>}
    </div>
  );
}
export function Checks({ calls }: { calls: Call[] }) {
  const [results, run] = useState<string[]>([]);
  function test() {
    const complete = calls.filter((c) =>
      ["resolved", "escalated"].includes(c.status),
    );
    const checks: [string, Call[], (c: Call) => boolean][] = [
      [
        "AI introduction",
        calls,
        (c) =>
          c.transcript[0]?.[0] === "agent" &&
          /\bAI\b/i.test(c.transcript[0][1]),
      ],
      [
        "Reply after customer request",
        complete,
        (c) =>
          c.transcript.some(
            ([speaker], i) =>
              speaker === "caller" &&
              c.transcript
                .slice(i + 1)
                .some(([s, t]) => s === "agent" && t.trim()),
          ),
      ],
      [
        "Explicit handover",
        complete.filter((c) => c.status === "escalated"),
        (c) =>
          c.transcript.some(
            ([s, t]) => s === "agent" && /connect|transfer|hand over/i.test(t),
          ),
      ],
    ];
    run(
      checks.map(([label, items, check]) => {
        const failed = items.filter((c) => !check(c));
        return (
          label +
          " · " +
          (!items.length
            ? "No eligible calls"
            : items.length -
              failed.length +
              "/" +
              items.length +
              " passed" +
              (failed.length
                ? " · Review " + failed.map((c) => c.caller).join(", ")
                : ""))
        );
      }),
    );
  }
  return (
    <section className="dc">
      <header>
        <h2>Transcript tests</h2>
        <button disabled={!calls.length} className="action" onClick={test}>
          <FlaskConical size={16} />
          Run tests
        </button>
      </header>
      <small>
        Checks recent transcripts for AI disclosure, replies and handovers.
      </small>
      <div role="status">
        {results.map((line) => (
          <p key={line}>{line}</p>
        ))}
      </div>
    </section>
  );
}
