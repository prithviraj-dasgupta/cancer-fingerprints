"use client";

import { useEffect, useRef, useState } from "react";
import { causeOf } from "@/lib/causes";
import { damage, rng, SPOTS, topSwap, type Change } from "@/lib/damage";
import type { RefKey } from "@/lib/references";
import { listen, tell } from "@/lib/tour";
import { Print, type PrintHandle } from "./Print";

type Tool = Extract<RefKey, "tobacco" | "uv" | "background">;

const TOOLS: { key: Tool; button: string; n: number; from: "top" | "bottom" | "anywhere" }[] = [
  { key: "tobacco", button: "Smoke", n: 105, from: "bottom" },
  { key: "uv", button: "Sunlight", n: 130, from: "top" },
  { key: "background", button: "Getting older", n: 22, from: "anywhere" },
];

const SAYS: Record<Tool, (n: number, swap: string) => string> = {
  tobacco: (n, swap) => `Smoke changed ${n} letters, most often from ${swap}.`,
  uv: (n, swap) => `Sunlight changed ${n} letters, nearly all from ${swap}.`,
  background: (n) => `Getting older changed ${n} letters. It’s slow, but it happens to everyone.`,
};

const names = (used: Tool[]) =>
  used
    .map((k) => TOOLS.find((t) => t.key === k)!.button.toLowerCase())
    .join(", ")
    .replace(/, (?=[^,]*$)/, " and ");

/** The top of the page: a healthy fingerprint of DNA, and three ways to damage it. */
export default function Lab({ patterns }: { patterns: Record<Tool, number[]> }) {
  const print = useRef<PrintHandle>(null);
  const taken = useRef(new Set<number>());
  const random = useRef(rng(21));
  const [last, setLast] = useState<{ tool: Tool; changes: Change[]; total: number } | null>(null);
  const [used, setUsed] = useState<Tool[]>([]);

  const run = (tool: (typeof TOOLS)[number]) => {
    // a second go with the same cause, or a print that is getting full, starts from healthy DNA again
    if (used.includes(tool.key)) {
      print.current?.reset();
      taken.current.clear();
      setUsed([tool.key]);
    } else setUsed([...used, tool.key]);
    const changes = damage(patterns[tool.key], tool.n, taken.current, random.current);
    changes.forEach((c) => taken.current.add(c.at));
    print.current?.hit(changes, causeOf(tool.key).colour, tool.from);
    setLast({ tool: tool.key, changes, total: taken.current.size });
    tell(tool.key);
  };

  const clear = () => {
    print.current?.reset();
    taken.current.clear();
    setUsed([]);
    setLast(null);
  };

  // a replayed tour starts from healthy DNA
  useEffect(() => listen((s) => s === "start" && clear()), []);

  const swap = last && topSwap(last.changes);
  return (
    <section className="lab wrap">
      <div className="lab-words">
        <h1>DNA remembers what damaged it</h1>
        <div className="lab-says" aria-live="polite">
          {last && swap ? (
            <p key={last.tool} className="swap">
              {SAYS[last.tool](last.changes.length, `${swap.from} to ${swap.to}`)}{" "}
              {used.length > 1 && "Same DNA, different marks. "}
              <button className="link" onClick={clear}>
                Start again
              </button>
            </p>
          ) : (
            <p>
              DNA is a long message in four letters: A, C, G and T. Smoke, sunlight and getting older each change it in
              their own way. Pick one.
            </p>
          )}
        </div>
      </div>
      <div className="lab-tools">
        <div className="tools" role="group" aria-label="Damage the DNA with">
          {TOOLS.map((t) => (
            <button
              key={t.key}
              className={`tool tool-${t.key}`}
              data-on={last?.tool === t.key ? "" : undefined}
              onClick={() => run(t)}
            >
              <i aria-hidden="true" />
              {t.button}
            </button>
          ))}
        </div>
      </div>
      <div className="lab-print card">
        <p className="card-top">
          <b>{used.length ? used.length === TOOLS.length
                ? "After all three"
                : `After ${names(used)}`
              : "Healthy DNA"}</b>
          <span>{last ? `${last.total} changed` : `${SPOTS.length.toLocaleString("en-GB")} letters`}</span>
        </p>
        <Print
          ref={print}
          label="A fingerprint drawn from the four DNA letters A, C, G and T. The buttons change some of them."
        />
      </div>
    </section>
  );
}
