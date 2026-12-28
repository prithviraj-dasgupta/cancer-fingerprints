import { summarise } from "./summary";
import type { Gallery, Tumour } from "./types";

export interface Preset {
  key: string;
  title: string;
  blurb: string;
  pick: (t: Tumour, g: Gallery) => boolean;
  /** Does this tumour show the kind clearly? Tabs open on one of these, and the page says so. */
  clear: (share: (group: string) => number) => boolean;
}

export const PRESETS: Preset[] = [
  {
    key: "lung-smoker",
    title: "Lung cancer, a smoker",
    blurb: "Lung tumours from people recorded as current smokers or recent ex-smokers.",
    pick: (t, g) => g.cohorts[t.c].type === "lung" && t.tag === "smoker",
    clear: (share) => share("tobacco") >= 0.5,
  },
  {
    key: "lung-never",
    title: "Lung cancer, never smoked",
    blurb: "Lung tumours from lifelong non-smokers. Often a very different picture.",
    pick: (t, g) => g.cohorts[t.c].type === "lung" && t.tag === "never",
    clear: (share) => share("tobacco") < 0.15 && share("apobec") >= 0.4,
  },
  {
    key: "skin",
    title: "Skin melanoma",
    blurb: "The cancer most clearly linked to sunlight.",
    pick: (t, g) => g.cohorts[t.c].type === "melanoma",
    clear: (share) => share("uv") >= 0.7,
  },
  {
    key: "bowel-msi",
    title: "Bowel cancer, repair defect",
    blurb: "Colon and rectal tumours flagged MSI, a sign the DNA spell-checker is broken.",
    pick: (t) => t.tag === "MSI",
    clear: (share) => share("mmr") >= 0.5,
  },
  {
    key: "bowel-mss",
    title: "Bowel cancer, repair intact",
    blurb: "Colon and rectal tumours flagged MSS, the common stable kind.",
    pick: (t) => t.tag === "MSS",
    clear: (share) => share("background") >= 0.5,
  },
];

/** Examples must also be rebuilt well by the known patterns, above the 0.90 warning line. */
export const EXAMPLE_MIN_COSINE = 0.93;

export const poolOf = (p: Preset, g: Gallery) => g.tumours.filter((t) => p.pick(t, g));

export function examplesOf(p: Preset, g: Gallery): Tumour[] {
  return poolOf(p, g).filter((t) => {
    if (t.cos < EXAMPLE_MIN_COSINE) return false;
    const shares = new Map(summarise(t.f, t.n, t.cos, g).groups);
    return p.clear((group) => shares.get(group) ?? 0);
  });
}

/** Tumours a visitor can open. Lung cases without a usable smoking group belong to no tab. */
export const openableCount = (g: Gallery) => g.tumours.filter((t) => PRESETS.some((p) => p.pick(t, g))).length;
