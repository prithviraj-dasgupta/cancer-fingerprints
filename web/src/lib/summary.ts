import type { Gallery, Tumour } from "./types";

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

/** Group share for one tumour (0 when absent). */
export function groupShare(t: Tumour, g: Gallery, group: string): number {
  const s = summarise(t.f, t.n, t.cos, g);
  return s.groups.find(([k]) => k === group)?.[1] ?? 0;
}

/** Share of `values` that are strictly below `x` (0..1). */
export function percentileBelow(values: number[], x: number): number {
  if (!values.length) return 0;
  return values.filter((v) => v < x).length / values.length;
}

export const pct = (x: number) => `${Math.round(100 * x)}%`;

/** Plain-English one-liner for what each group of signatures usually means. Hedged on purpose. */
export const LAYMAN: Record<string, string> = {
  tobacco:
    "Tobacco smoke leaves a recognisable scar pattern in DNA. This pattern is consistent with that. It cannot tell you whether this person smoked.",
  uv: "Sunlight's ultraviolet rays leave a very distinctive pattern, mostly one letter of the DNA code swapped for another at neighbouring pyrimidine bases.",
  apobec:
    "A family of natural enzymes that normally fight viruses can sometimes edit our own DNA by mistake. Their edits leave a recognisable pattern.",
  mmr: "Cells have a spell-checker that fixes copying mistakes. When it is broken, small mistakes pile up in a way that looks different from other causes.",
  pole: "One of the enzymes that copies DNA has a proof-reading part. When that part is broken, mistakes pile up very quickly.",
  ros: "Reactive oxygen molecules, a by-product of normal cell chemistry, can damage DNA. This explanation is only proposed.",
  background:
    "Most cells collect a steady trickle of mistakes as we age. Some of these have a known cause; two of them (SBS5, SBS40a) do not.",
  unknown_other: "Scientists have seen this pattern but do not yet know what causes it.",
};

/** Short names for the one-line result. The full labels stay beside the bars. */
const SHORT: Record<string, string> = {
  tobacco: "tobacco smoking",
  uv: "UV light",
  apobec: "APOBEC enzyme activity",
  mmr: "a DNA mismatch-repair defect",
  pole: "a DNA polymerase epsilon proofreading defect",
  ros: "oxidative DNA damage (proposed)",
  background: "ageing and background processes (partly unknown cause)",
  unknown_other: "a pattern of unknown cause",
};

/** The result in one line. The exact shares are in the bars under it, so no numbers here. */
export function leadLine(groups: [string, number][]): string {
  const name = (k: string) => SHORT[k] ?? "a pattern with no listed cause";
  const [first, second] = groups;
  if (first[1] >= 0.5) return `Mostly consistent with ${name(first[0])}`;
  if (second && first[1] - second[1] < 0.1) return `A mix, led by ${name(first[0])} and ${name(second[0])}`;
  return `Largest share consistent with ${name(first[0])}`;
}
