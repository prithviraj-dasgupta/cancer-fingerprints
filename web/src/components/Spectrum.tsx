import { SUB_COLOURS, SUB_ORDER } from "@/lib/palette";
import { plotOrder } from "@/lib/spectrum";

/**
 * The 96-channel profile: every mutation sorted by the letter change and its two neighbours.
 * Labels and caption are HTML so they stay readable on a phone; the bars stretch to any width.
 * Each bar is a scaleY from the baseline, so a new tumour morphs the chart instead of redrawing it.
 */
export function Spectrum(props: { channels: string[]; counts: number[] }) {
  const order = plotOrder(props.channels);
  const channels = order.map((i) => props.channels[i]);
  const counts = order.map((i) => props.counts[i]);
  const total = counts.reduce((a, b) => a + b, 0) || 1;
  const frac = counts.map((c) => c / total);
  const max = Math.max(...frac, 0.01);
  const W = 960;
  const H = 150;
  const bw = W / 96;
  const subOf = (ch: string) => ch.slice(2, 5);
  const best = frac.indexOf(Math.max(...frac));
  return (
    <figure>
      <div className="grid grid-cols-6" aria-hidden="true">
        {SUB_ORDER.map((s) => (
          <span
            key={s}
            className="mx-px rounded-[4px] py-0.5 text-center text-[11px] font-bold text-[#151517] tabular-nums"
            style={{ background: SUB_COLOURS[s] }}
          >
            {s}
          </span>
        ))}
      </div>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="none"
        role="img"
        aria-label={`Bar chart of this tumour's 96 mutation types. The tallest bar is ${channels[best]}, ${(100 * frac[best]).toFixed(0)}% of mutations.`}
        className="mt-2 block h-32 w-full sm:h-40"
      >
        {frac.map((v, i) => (
          <rect
            key={channels[i]}
            className="spec-bar"
            x={i * bw + 1}
            y={4}
            width={bw - 2}
            height={H - 5}
            fill={SUB_COLOURS[subOf(channels[i])]}
            style={{ transform: `scaleY(${v / max})`, "--i": i } as React.CSSProperties}
          >
            <title>{`${channels[i]}: ${counts[i]} of ${total} mutations (${(100 * v).toFixed(1)}%)`}</title>
          </rect>
        ))}
        <line x1={0} x2={W} y1={H - 0.5} y2={H - 0.5} stroke="var(--line)" vectorEffect="non-scaling-stroke" />
      </svg>
      <figcaption className="mt-3 text-sm leading-relaxed text-muted md:text-xs">
        96 mutation types, each read with the letters on either side. Taller bar means more of this tumour&apos;s
        mutations.
      </figcaption>
    </figure>
  );
}
