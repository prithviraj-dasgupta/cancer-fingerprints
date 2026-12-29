import print from "./print.json";
import { SUB_ORDER } from "./palette";

/** A small, repeatable random number generator, so the server and every visitor get the same DNA. */
export function rng(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Where every letter sits: x, y and angle in letter-widths, plus its ridge so neighbours can be read. */
export interface Spot {
  x: number;
  y: number;
  a: number;
  ridge: number;
}
export const PRINT = { w: print.w, h: print.h };
export const SPOTS: Spot[] = print.ridges.flatMap((r, ridge) =>
  Array.from({ length: r.length / 3 }, (_, i) => ({ x: r[3 * i], y: r[3 * i + 1], a: r[3 * i + 2], ridge })),
);

const random = rng(7);
export const HEALTHY: string[] = SPOTS.map(() => "ACGT"[Math.floor(random() * 4)]);

export interface Change {
  at: number;
  to: string;
}

const BASES = "ACGT";
/** Index of a change in plot order: six swaps, each split by the letter before and the letter after. */
export const channelIndex = (before: string, from: string, to: string, after: string) =>
  SUB_ORDER.findIndex((s) => s === `${from}>${to}`) * 16 + BASES.indexOf(before) * 4 + BASES.indexOf(after);

/**
 * Pick `n` letters to change so that the mix follows `pattern` (96 shares from real tumours), taking the
 * neighbouring letters into account. Letters already in `taken` are left alone.
 */
export function damage(pattern: number[], n: number, taken: Set<number>, next: () => number): Change[] {
  const spots: { at: number; to: string; ch: number }[] = [];
  const count = new Array<number>(96).fill(0);
  for (let i = 1; i < SPOTS.length - 1; i++) {
    const from = HEALTHY[i];
    if (
      (from !== "C" && from !== "T") ||
      SPOTS[i - 1].ridge !== SPOTS[i].ridge ||
      SPOTS[i + 1].ridge !== SPOTS[i].ridge
    )
      continue;
    for (const to of BASES) {
      if (to === from) continue;
      const ch = channelIndex(HEALTHY[i - 1], from, to, HEALTHY[i + 1]);
      count[ch]++;
      if (!taken.has(i)) spots.push({ at: i, to, ch });
    }
  }
  // weighted draw without replacement (Efraimidis and Spirakis): the largest u^(1/w) win
  const ranked = spots
    .filter((s) => pattern[s.ch] > 0)
    .map((s) => ({ ...s, key: Math.log(next()) / (pattern[s.ch] / count[s.ch]) }))
    .sort((a, b) => b.key - a.key);
  const out: Change[] = [];
  const used = new Set<number>();
  for (const s of ranked) {
    if (out.length === n) break;
    if (used.has(s.at)) continue;
    used.add(s.at);
    out.push({ at: s.at, to: s.to });
  }
  return out;
}

/** The most common swap in a set of changes, and its share. */
export function topSwap(changes: Change[]): { from: string; to: string; share: number } {
  const n = new Map<string, number>();
  for (const c of changes) n.set(HEALTHY[c.at] + c.to, (n.get(HEALTHY[c.at] + c.to) ?? 0) + 1);
  const [k, v] = [...n].sort((a, b) => b[1] - a[1])[0];
  return { from: k[0], to: k[1], share: v / changes.length };
}

// patches rather than a perfect bullseye: distance from the core plus a slow wobble
const RANK = SPOTS.map((s, i) => {
  const dx = s.x - PRINT.w / 2;
  const dy = (s.y - PRINT.h / 2) * 0.78;
  return { i, d: Math.hypot(dx, dy) + 2.2 * Math.sin(s.x * 0.33 + 1.2) + 2.2 * Math.cos(s.y * 0.29 + s.x * 0.12) };
})
  .sort((a, b) => a.d - b.d)
  .map((r) => r.i);

/** Hand every letter to one group, so the coloured area is that group's share. Largest group in the middle. */
export function paint(groups: [string, number][]): string[] {
  const out = new Array<string>(SPOTS.length);
  let start = 0;
  let sum = 0;
  groups.forEach(([k, v], j) => {
    sum += v;
    const end = j === groups.length - 1 ? SPOTS.length : Math.round(sum * SPOTS.length);
    for (let r = start; r < end; r++) out[RANK[r]] = k;
    start = end;
  });
  return out;
}
