import { summarise } from "./summary";
import type { Gallery, Tumour } from "./types";

export interface Dot {
  id: string;
  x: number;
  row: number;
}

/** Share of a tumour's mutations explained by the given signatures (0..1). */
export function sigShare(t: Tumour, sigs: string[]): number {
  return sigs.reduce((a, s) => a + (t.f[s] ?? 0), 0);
}

const MMR = ["SBS6", "SBS14", "SBS15", "SBS20", "SBS26", "SBS44"];
const UV = ["SBS7a", "SBS7b", "SBS7c", "SBS7d"];

export function lungDots(g: Gallery): { dots: Dot[]; neverHigh: number; neverN: number } {
  const dots: Dot[] = [];
  let neverHigh = 0;
  let neverN = 0;
  for (const t of g.tumours) {
    if (g.cohorts[t.c].project !== "TCGA-LUAD") continue;
    const x = sigShare(t, ["SBS4"]);
    if (t.tag === "smoker") dots.push({ id: t.id, x, row: 0 });
    if (t.tag === "never") {
      dots.push({ id: t.id, x, row: 1 });
      neverN++;
      if (x > 0.25) neverHigh++;
    }
  }
  return { dots, neverHigh, neverN };
}

export function melanomaDots(g: Gallery): Dot[] {
  return g.tumours
    .filter((t) => g.cohorts[t.c].project === "TCGA-SKCM")
    .map((t) => ({ id: t.id, x: sigShare(t, UV), row: 0 }));
}

export function bowelDots(g: Gallery): Dot[] {
  return g.tumours
    .filter((t) => t.tag === "MSI" || t.tag === "MSS")
    .map((t) => ({ id: t.id, x: sigShare(t, MMR), row: t.tag === "MSI" ? 0 : 1 }));
}

/** Deterministic vertical jitter so the dots do not move between renders. */
export function jitter(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  return ((h >>> 0) % 1000) / 1000 - 0.5;
}

export function topGroupLabel(t: Tumour, g: Gallery): string {
  return g.groups[summarise(t.f, t.n, t.cos, g).groups[0][0]]?.label ?? "";
}
