import type { Gallery } from "./types";

/** Same cut-offs as src/fingerprints/explain.py (kept in step by summary.test.ts). */
export const HEADLINE_MIN_GROUP = 0.05;
export const NOTE_MIN_SIGNATURE = 0.02;
export const LOW_COSINE_THRESHOLD = 0.9;
export const MIN_SNVS = 50;

/** Python's round(): halves go to the even neighbour (JS Math.round rounds them up). */
export function roundHalfEven(x: number): number {
  const r = Math.round(x);
  return Math.abs(x % 1) === 0.5 && r % 2 !== 0 ? r - 1 : r;
}

export function round5(x: number): number {
  return 5 * roundHalfEven((100 * x) / 5);
}

export interface Summary {
  /** [group id, share], largest first, shares add to 1 */
  groups: [string, number][];
  headline: string;
  unknownFraction: number;
  lowConfidence: boolean;
  lowFit: boolean;
}

export function summarise(
  f: Record<string, number>,
  n: number,
  cos: number,
  g: Pick<Gallery, "signatures" | "groups" | "groupOrder">,
): Summary {
  const total = Object.values(f).reduce((a, b) => a + Math.max(b, 0), 0);
  const sig = Object.entries(f)
    .map(([s, v]) => [s, Math.max(v, 0) / total] as [string, number])
    .filter(([, v]) => v > 0);
  const byGroup = new Map<string, number>();
  for (const [s, v] of sig) {
    const grp = g.signatures[s]?.group ?? "unmapped";
    byGroup.set(grp, (byGroup.get(grp) ?? 0) + v);
  }
  const gsum = [...byGroup.values()].reduce((a, b) => a + b, 0);
  const groups = [...byGroup.entries()]
    .map(([k, v]) => [k, v / gsum] as [string, number])
    .sort((a, b) => b[1] - a[1]);
  const label = (k: string) => g.groups[k]?.label ?? "signature without aetiology entry";
  const big = groups.filter(([, v]) => v >= HEADLINE_MIN_GROUP);
  const small = groups.filter(([, v]) => v < HEADLINE_MIN_GROUP);
  const parts = big.map(([k, v]) => `~${round5(v)}% ${label(k)}`);
  if (small.length) parts.push("other small contributions (each under 5%)");
  const unknownFraction = sig
    .filter(([s]) => g.signatures[s]?.status === "unknown")
    .reduce((a, [, v]) => a + v, 0);
  const lowFit = cos < LOW_COSINE_THRESHOLD;
  return {
    groups,
    headline: "Most consistent with: " + parts.join(", "),
    unknownFraction,
    lowConfidence: n < MIN_SNVS || lowFit,
    lowFit,
  };
}

export const pct = (x: number) => `${Math.round(100 * x)}%`;
