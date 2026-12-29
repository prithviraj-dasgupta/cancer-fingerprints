"use client";

import { useState } from "react";

/**
 * A tumour's pattern: 96 bars, one for each kind of letter change. With `mirror`, a suspect's bars hang
 * underneath, so a match looks like a reflection in water. Bars are scaled, so changes glide.
 */
export function Pattern({
  bars,
  mirror,
  colour,
  band,
  label,
  className = "",
}: {
  bars: number[];
  mirror?: number[] | null;
  colour?: string;
  /** first and last bar of a stretch to mark with a grey band */
  band?: [number, number];
  /** leave empty for a decorative copy whose meaning is in the text beside it */
  label: string;
  className?: string;
}) {
  // while the lower bars slide away they keep the colour and scale they had
  const [last, setLast] = useState({ colour, under: 1 });
  const shown = mirror ? { colour, under: Math.max(...mirror) } : last;
  if (shown.colour !== last.colour || shown.under !== last.under) setLast(shown);
  const top = Math.max(...bars);
  const two = mirror !== undefined;
  const H = 100;
  return (
    <svg
      viewBox={`0 0 960 ${two ? 2 * H + 4 : H}`}
      preserveAspectRatio="none"
      {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}
      className={`pattern ${className}`}
    >
      {band && (
        <rect
          x={band[0] * 10 - 4}
          y={0}
          width={(band[1] - band[0]) * 10 + 18}
          height="100%"
          className="band"
          // it reaches down only once there is a pattern below to compare
          style={{ transform: `scaleY(${two && !mirror ? 0.49 : 1})` }}
        />
      )}
      {bars.map((v, i) => (
        <g key={i}>
          <rect
            x={i * 10 + 1}
            y={0}
            width={8}
            height={H}
            style={{ transform: `scaleY(${v / top})`, transformOrigin: `0 ${H}px` }}
            fill="currentColor"
          />
          {two && (
            <rect
              x={i * 10 + 1}
              y={H + 4}
              width={8}
              height={H}
              style={{ transform: `scaleY(${mirror ? mirror[i] / shown.under : 0})`, transformOrigin: `0 ${H + 4}px` }}
              fill={shown.colour ?? "transparent"}
            />
          )}
        </g>
      ))}
    </svg>
  );
}
