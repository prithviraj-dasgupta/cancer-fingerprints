import { EXAMPLE_MIN_COSINE, PRESETS, poolOf } from "./presets";
import { plotOrder } from "./spectrum";
import { summarise } from "./summary";
import type { Gallery, Tumour } from "./types";

/**
 * What each cause's pattern looks like, averaged from clear-cut real tumours in this gallery. These are
 * TCGA averages made here, not COSMIC's reference signatures, which may not be published (decision D1).
 */
export type RefKey = "tobacco" | "uv" | "mmr" | "background";

const RULES: Record<RefKey, { preset: string; min: number }> = {
  tobacco: { preset: "lung-smoker", min: 0.6 },
  uv: { preset: "skin", min: 0.9 },
  mmr: { preset: "bowel-msi", min: 0.6 },
  background: { preset: "bowel-mss", min: 0.8 },
};

const shareOf = (t: Tumour, g: Gallery, group: string) =>
  summarise(t.f, t.n, t.cos, g).groups.find(([k]) => k === group)?.[1] ?? 0;

export const inPlotOrder = (g: Gallery, t: Tumour) => {
  const total = t.s.reduce((a, b) => a + b, 0);
  return plotOrder(g.channels).map((i) => t.s[i] / total);
};

export function clearTumours(g: Gallery, key: RefKey): Tumour[] {
  const { preset, min } = RULES[key];
  const p = PRESETS.find((x) => x.key === preset)!;
  return poolOf(p, g).filter((t) => t.cos >= 0.95 && t.n >= 100 && shareOf(t, g, key) >= min);
}

const round = (x: number) => Math.round(x * 1e4) / 1e4;

export function references(g: Gallery): Record<RefKey, number[]> {
  const mean = (key: RefKey) => {
    const rows = clearTumours(g, key).map((t) => inPlotOrder(g, t));
    return rows[0].map((_, i) => round(rows.reduce((a, r) => a + r[i], 0) / rows.length));
  };
  return { tobacco: mean("tobacco"), uv: mean("uv"), mmr: mean("mmr"), background: mean("background") };
}

export interface Case {
  id: string;
  pattern: number[];
  groups: [string, number][];
}

/** The stretch of the chart that holds a pattern's tall bars: everything at least a fifth of the tallest. */
export function tallBars(pattern: number[]): [number, number] {
  const tall = Math.max(...pattern) / 5;
  return [pattern.findIndex((v) => v >= tall), pattern.findLastIndex((v) => v >= tall)];
}

/** Four puzzles, easiest first. The last one has no match among the suspects. */
export const ROUNDS = [
  { preset: "skin", answer: "uv", min: 0.9 },
  { preset: "lung-smoker", answer: "tobacco", min: 0.65 },
  { preset: "bowel-msi", answer: "mmr", min: 0.65 },
  { preset: "lung-never", answer: "none", min: 0.55 },
] as const;

export function cases(g: Gallery, perRound = 4): Case[][] {
  return ROUNDS.map(({ preset, answer, min }) => {
    const led = answer === "none" ? "apobec" : answer;
    return poolOf(
      PRESETS.find((p) => p.key === preset)!,
      g,
    )
      .filter(
        (t) => t.cos >= EXAMPLE_MIN_COSINE && t.n >= 200 && shareOf(t, g, led) >= min && shareOf(t, g, led) < 0.98,
      )
      .sort((a, b) => shareOf(b, g, led) - shareOf(a, g, led))
      .slice(0, perRound)
      .map((t) => ({
        id: t.id,
        pattern: inPlotOrder(g, t).map(round),
        groups: summarise(t.f, t.n, t.cos, g).groups.map(([k, v]) => [k, round(v)] as [string, number]),
      }));
  });
}
