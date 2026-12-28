import { useEffect, useState } from "react";
import type { Call } from "./data";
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
export function Voice({ call }: { call?: Call }) {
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
export function Conversation({
  call,
  full = false,
}: {
  call?: Call;
  full?: boolean;
}) {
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
          <div className={name === "caller" ? "customer" : name} key={i}>
            <b>{name === "agent" ? "✳" : call.caller.slice(0, 1)}</b>
            <p>{line}</p>
          </div>
        ))
      )}
    </div>
  );
}
