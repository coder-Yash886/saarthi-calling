import { series, type Report } from "./data";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  RadarChart,
  PolarRadiusAxis,
  PolarGrid,
  PolarAngleAxis,
  Radar,
} from "recharts";

export function Monthly({
  report,
  year,
  change,
}: {
  report: Report;
  year: number;
  change: (y: number) => void;
}) {
  const data = series(report).map((r) => ({
    month: r.month,
    "Total calls": r.total,
    Resolved: r.resolved,
    Escalated: r.escalated,
  }));
  const colors = ["var(--ink)", "#387df6", "#ff9e39"];
  const labels = ["Total calls", "Resolved", "Escalated"];
  return (
    <section className="dc monthly">
      <header>
        <h2>Calls Per Month</h2>
        <div className="keys">
          {labels.map((k, i) => (
            <span key={k}>
              <i style={{ background: colors[i] }} />
              {k}
            </span>
          ))}
        </div>
        <select
          aria-label="Report year"
          value={year}
          onChange={(e) => change(Number(e.target.value))}
        >
          {Array.from(
            { length: 6 },
            (_, i) => new Date().getFullYear() - i,
          ).map((y) => (
            <option key={y}>{y}</option>
          ))}
        </select>
      </header>
      <div className="plot">
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <LineChart
            data={data}
            margin={{ top: 10, right: 16, left: 0, bottom: 0 }}
          >
            <CartesianGrid stroke="var(--rule)" vertical={false} />
            <XAxis
              dataKey="month"
              tickLine={false}
              axisLine={false}
              tickMargin={10}
              minTickGap={12}
            />
            <YAxis
              width={42}
              tickLine={false}
              axisLine={false}
              allowDecimals={false}
              domain={report.demo ? [0, 1500] : [0, "auto"]}
              ticks={
                report.demo ? [0, 250, 500, 750, 1000, 1250, 1500] : undefined
              }
              tickFormatter={(n) => (n >= 1000 ? n / 1000 + "k" : String(n))}
            />
            <Tooltip
              reverseDirection={{ x: true, y: false }}
              itemSorter={(item) => labels.indexOf(String(item.name))}
              defaultIndex={report.demo ? 6 : undefined}
              labelFormatter={(label) =>
                report.demo ? "Call Overview" : label
              }
              contentStyle={{
                background: "var(--surface)",
                border: "none",
                borderRadius: 14,
                boxShadow: "0 8px 28px #132e5126",
              }}
              cursor={{ strokeDasharray: "4 4", stroke: "var(--ink)" }}
            />
            {labels.map((label, i) => (
              <Line
                key={label}
                type="monotoneX"
                dataKey={label}
                stroke={colors[i]}
                strokeWidth={1.5}
                strokeDasharray={i === 1 ? undefined : "6 5"}
                dot={false}
                activeDot={{ r: 4 }}
                isAnimationActive={false}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}

export function Mini({
  index,
  demo,
  values,
  total,
}: {
  index: number;
  demo: boolean;
  values: number[];
  total: number;
}) {
  const sum = values.reduce((a, b) => a + b, 0);
  const peak = Math.max(...values, 1);
  const share = demo ? 0.74 : total ? sum / total : 0;
  const angle = Math.PI * share;
  return (
    <svg viewBox="0 0 160 88" aria-hidden="true">
      {index === 0 ? (
        <>
          <path
            d="M5 83 A75 75 0 0 1 155 83"
            stroke="var(--rule)"
            strokeWidth="5"
            fill="none"
          />
          <path
            d="M5 83 A75 75 0 0 1 155 83"
            stroke="#4387fa"
            pathLength="100"
            strokeDasharray={share * 100 + " 100"}
            strokeWidth="5"
            fill="none"
          />
          <circle
            cx={80 - 75 * Math.cos(angle)}
            cy={83 - 75 * Math.sin(angle)}
            r="5"
            fill="#4387fa"
            stroke="white"
            strokeWidth="2"
          />
          <text x="80" y="66" textAnchor="middle" fill="var(--muted)">
            {demo
              ? Math.floor(total / 1000) + "k+"
              : total
                ? Math.round(share * 100) + "%"
                : "—"}
          </text>
        </>
      ) : index === 1 ? (
        demo ? (
          [
            5, 6, 11, 7, 6, 9, 5, 3, 4, 2, 5, 2, 1, 2, 1, 1, 4, 2, 1, 1, 5, 7,
            14, 9, 11, 5, 4, 3, 5, 2, 1, 3, 2, 1, 5, 2, 1, 1,
          ].map((n, i) => (
            <g key={i} fill={i < 20 ? "#d6d9df" : "#ffa344"}>
              {Array.from({ length: n }, (_, j) => (
                <circle
                  key={j}
                  cx={3 + i * 4.14}
                  cy={
                    81 -
                    4.6 * j -
                    [
                      9, 12, 18, 14, 15, 16, 10, 8, 6, 5, 5, 3, 0, 4, 1, 0, 9,
                      5, 0, 0, 9, 13, 20, 18, 13, 9, 8, 5, 9, 3, 0, 5, 2, 0, 10,
                      4, 0, 0,
                    ][i]
                  }
                  r="1.32"
                />
              ))}
            </g>
          ))
        ) : (
          values.map((n, i) => (
            <g key={i} fill={i < 6 ? "#bdc9d9" : "#ffa442"}>
              {Array.from(
                { length: Math.max(1, Math.ceil((n / peak) * 16)) },
                (_, j) => (
                  <circle
                    key={j}
                    cx={4 + i * 13.6}
                    cy={82 - j * 5}
                    r="2"
                    opacity={n ? 1 : 0.35}
                  />
                ),
              )}
            </g>
          ))
        )
      ) : demo ? (
        <>
          <path
            d="M1 48 C20 63 34 103 48 66 S65 -9 80 10 S98 74 159 74"
            stroke="#4387fa"
            strokeWidth="1.7"
            fill="none"
          />
          <circle cx="74" cy="5" r="4" fill="#4387fa" stroke="white" />
        </>
      ) : (
        <polyline
          points={values
            .map((n, i) => 3 + i * 14 + "," + (80 - (n / peak) * 72))
            .join(" ")}
          stroke="#4284f6"
          strokeWidth="2"
          fill="none"
          strokeLinejoin="round"
        />
      )}
    </svg>
  );
}
export function Heatmap({ report }: { report: Report }) {
  const peak = Math.max(...report.heat.map((r) => r.n), 1);
  const start = Math.min(
    13,
    Math.max(0, (report.heat.find((r) => r.n === peak)?.h ?? 16) - 5),
  );
  const hours = Array.from({ length: 11 }, (_, i) => i + start);
  return (
    <section className="dc heat">
      <header>
        <h2>Peak Call Hours</h2>
        <div className="keys">
          {report.demo ? (
            [1, 2, 3, 4]
              .map((level) => String(Math.ceil((peak * level) / 4)))
              .map((label, i) => (
                <span key={label}>
                  <i className={"tone" + (i + 1)} />
                  {label}
                </span>
              ))
          ) : (
            <>
              Low{" "}
              {[1, 2, 3, 4].map((n) => (
                <i key={n} className={"tone" + n} />
              ))}{" "}
              High
            </>
          )}
        </div>
      </header>
      <div className="matrix">
        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day, i) => (
          <div key={day}>
            <span>{day}</span>
            {hours.map((h) => {
              const n =
                report.heat.find((r) => r.d === i + 1 && r.h === h)?.n ?? 0;
              return (
                <i
                  key={h}
                  className={
                    "tone" +
                    (report.demo
                      ? [0, 2, 3, 4][Math.ceil((n / peak) * 4) - 1]
                      : Math.ceil((n / peak) * 4))
                  }
                  title={day + " " + h + ":00 IST · " + n + " calls"}
                />
              );
            })}
          </div>
        ))}
        <div>
          <span />
          {hours.map((h) => (
            <span key={h}>
              {h % 12 || 12}
              {h < 12 ? "am" : "pm"}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
export function Performance({ report }: { report: Report }) {
  const scores = [
    "Understanding",
    report.demo ? "Empathy" : "Speed",
    "Accuracy",
    "Resolution",
    "Response",
  ].map((skill, i) => ({ skill, score: report.quality[i] ?? 0 }));
  return (
    <section className="dc performance">
      <h2>AI Agent Performance</h2>
      <div className="plot">
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <RadarChart data={scores} outerRadius="67%">
            <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
            <PolarGrid gridType="circle" stroke="var(--rule)" />
            <PolarAngleAxis
              dataKey="skill"
              tick={{ fontSize: 10, fill: "var(--muted)" }}
            />
            <Radar
              dataKey="score"
              stroke="#f89c35"
              fill="#ffad4d"
              fillOpacity={0.34}
              isAnimationActive={false}
            />
            <text
              x="50%"
              y="51%"
              fill="var(--orange)"
              textAnchor="middle"
              fontSize="12"
            >
              {report.demo
                ? "Excellent"
                : report.quality.length
                  ? Math.round(report.quality.reduce((a, b) => a + b) / 5) + "%"
                  : "No scores"}
            </text>
          </RadarChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
