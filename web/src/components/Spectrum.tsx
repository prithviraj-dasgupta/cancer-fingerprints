import { SUB_COLOURS, SUB_ORDER } from "@/lib/palette";

/** The 96-channel profile: every mutation sorted by the letter change and its two neighbours. */
export function Spectrum({ channels, counts }: { channels: string[]; counts: number[] }) {
  const total = counts.reduce((a, b) => a + b, 0) || 1;
  const frac = counts.map((c) => c / total);
  const max = Math.max(...frac, 0.01);
  const W = 960;
  const H = 210;
  const top = 34;
  const base = H - 38;
  const bw = W / 96;
  const subOf = (ch: string) => ch.slice(2, 5);
  const best = frac.indexOf(Math.max(...frac));
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-label={`Bar chart of this tumour's 96 mutation types. The tallest bar is ${channels[best]}, ${(100 * frac[best]).toFixed(0)}% of mutations.`}
      className="h-auto w-full"
    >
      {SUB_ORDER.map((s, i) => (
        <g key={s}>
          <rect x={i * 16 * bw + 2} y={6} width={16 * bw - 4} height={20} rx={3} fill={SUB_COLOURS[s]} />
          <text x={i * 16 * bw + 8 * bw} y={20.5} textAnchor="middle" fontSize={12} fontWeight={700} fill="#151517">
            {s}
          </text>
        </g>
      ))}
      <line x1={0} x2={W} y1={base} y2={base} stroke="var(--line)" />
      {frac.map((v, i) => {
        const h = ((base - top - 4) * v) / max;
        return (
          <rect key={channels[i]} x={i * bw + 1} y={base - h} width={bw - 2} height={h} rx={1} fill={SUB_COLOURS[subOf(channels[i])]}>
            <title>{`${channels[i]}: ${counts[i]} of ${total} mutations (${(100 * v).toFixed(1)}%)`}</title>
          </rect>
        );
      })}
      <text x={0} y={H - 8} fontSize={11} fill="var(--muted)">
        96 mutation types, each read with the letters on either side. Taller bar means more of this tumour&apos;s mutations.
      </text>
    </svg>
  );
}
