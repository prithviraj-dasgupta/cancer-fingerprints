import { jitter, type Dot } from "@/lib/findings";

/** One dot per tumour, grouped in rows, along a 0 to 100% axis. */
export function StripPlot({
  dots,
  rows,
  colours,
  label,
}: {
  dots: Dot[];
  rows: string[];
  colours: string[];
  label: string;
}) {
  const W = 560;
  const rowH = 74;
  const left = 150;
  const H = rows.length * rowH + 34;
  const plotW = W - left - 12;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label} className="h-auto w-full">
      {[0, 0.25, 0.5, 0.75, 1].map((v) => (
        <g key={v}>
          <line x1={left + v * plotW} x2={left + v * plotW} y1={4} y2={rows.length * rowH + 4} stroke="var(--line)" />
          <text x={left + v * plotW} y={H - 8} textAnchor="middle" fontSize={11} fill="var(--muted)">
            {Math.round(v * 100)}%
          </text>
        </g>
      ))}
      {rows.map((r, i) => (
        <text key={r} x={left - 10} y={i * rowH + rowH / 2 + 8} textAnchor="end" fontSize={12.5} fontWeight={600} fill="var(--ink)">
          {r.split("\n").map((line, j) => (
            <tspan key={line} x={left - 10} dy={j === 0 ? 0 : 15}>
              {line}
            </tspan>
          ))}
        </text>
      ))}
      {dots.map((d) => (
        <circle
          key={d.id}
          cx={left + Math.min(Math.max(d.x, 0), 1) * plotW}
          cy={d.row * rowH + rowH / 2 + 4 + jitter(d.id) * (rowH - 16)}
          r={3.4}
          fill={colours[d.row]}
          fillOpacity={0.55}
        />
      ))}
    </svg>
  );
}
