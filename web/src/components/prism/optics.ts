/**
 * 2D optics for the hero's light beam: a white ray split by a glass prism.
 *
 * Everything here is pure maths on a flat "light plane" (CSS pixels, y pointing down), so it can be
 * unit tested without a browser. The drawing and the 3D glass live in engine.ts and glass.ts.
 *
 * The physics is real but simplified: Cauchy dispersion, vector Snell refraction, unpolarised Fresnel
 * reflectance and total internal reflection. The dispersion is exaggerated on purpose (n spans about
 * 1.4 to 1.8) so the rainbow is wide enough to see.
 *
 * The colours are NOT physical. The spread of wavelengths is cut into six equal groups, and each group is
 * painted in the colour of one of the six substitution classes (C>A ... T>G) used by the spectrum charts on
 * the page. It is a picture of the idea (one pile of mutations, separated into classes), not data.
 */
import { SUB_COLOURS, SUB_ORDER } from "../../lib/palette";

export type V2 = [number, number];

export interface Triangle {
  /** Vertices: 0 top, 1 right, 2 left (y down). */
  p: [V2, V2, V2];
  /** Outward unit normal of edge i (edge i runs from p[i] to p[(i + 1) % 3]). */
  n: [V2, V2, V2];
  S: number;
  R: number;
  cx: number;
  cy: number;
}

/** Equilateral triangle, apex up, side S, centred on (cx, cy). Edge 0 = right face, 1 = base, 2 = left face. */
export function layoutTriangle(cx: number, cy: number, S: number): Triangle {
  const R = S / Math.sqrt(3);
  const p: [V2, V2, V2] = [
    [cx, cy - R],
    [cx + S / 2, cy + R / 2],
    [cx - S / 2, cy + R / 2],
  ];
  const n = [0, 1, 2].map((i) => {
    const a = p[i];
    const b = p[(i + 1) % 3];
    // the centre is inside, so the edge midpoint minus the centre points outwards
    const mx = (a[0] + b[0]) / 2 - cx;
    const my = (a[1] + b[1]) / 2 - cy;
    const l = Math.hypot(mx, my);
    return [mx / l, my / l] as V2;
  }) as [V2, V2, V2];
  return { p, n, S, R, cx, cy };
}

/** Cauchy dispersion, wavelength in nm. */
export function cauchy(nm: number): number {
  const um = nm / 1000;
  return 1.2 + 0.1 / (um * um);
}

export const N_WAVES = 72;
export const WAVELENGTHS: number[] = Array.from({ length: N_WAVES }, (_, i) => 410 + (285 * i) / (N_WAVES - 1));

/** Piecewise approximation of the visible spectrum, 0..1 per channel. */
export function spectrumRGB(nm: number): [number, number, number] {
  let r = 0;
  let g = 0;
  let b = 0;
  if (nm < 440) {
    r = (440 - nm) / 60;
    b = 1;
  } else if (nm < 490) {
    g = (nm - 440) / 50;
    b = 1;
  } else if (nm < 510) {
    g = 1;
    b = (510 - nm) / 20;
  } else if (nm < 580) {
    r = (nm - 510) / 70;
    g = 1;
  } else if (nm < 645) {
    r = 1;
    g = (645 - nm) / 65;
  } else {
    r = 1;
  }
  // soften the ends of the visible range
  let k = 1;
  if (nm < 425) k = 0.55 + (0.45 * (nm - 410)) / 15;
  if (nm > 660) k = 1 - (0.45 * (nm - 660)) / 35;
  return [r * k, g * k, b * k];
}

export interface WaveColour {
  nm: number;
  n: number;
  /** saturated colour for the band fills */
  vivid: [number, number, number];
  /** white-balanced colour (max channel 1) ... */
  core: [number, number, number];
  /** ... and its weight: summing core * weight over all wavelengths gives exactly (1, 1, 1) */
  weight: number;
}

const hexRGB = (hex: string): [number, number, number] => {
  const v = parseInt(hex.slice(1), 16);
  return [((v >> 16) & 255) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255];
};

/** Which of the six substitution classes wavelength i is painted as (shortest wavelengths = C>A). */
export function classOf(i: number): (typeof SUB_ORDER)[number] {
  return SUB_ORDER[Math.min(SUB_ORDER.length - 1, Math.floor((i * SUB_ORDER.length) / N_WAVES))];
}

export function buildPalette(): WaveColour[] {
  const vivid = WAVELENGTHS.map((_, i) => hexRGB(SUB_COLOURS[classOf(i)]));
  const sum = [0, 0, 0];
  for (const c of vivid) for (let k = 0; k < 3; k++) sum[k] += c[k];
  return WAVELENGTHS.map((nm, i) => {
    const bal = vivid[i].map((v, k) => v / sum[k]) as [number, number, number];
    const weight = Math.max(...bal, 1e-9);
    return {
      nm,
      n: cauchy(nm),
      vivid: vivid[i],
      core: bal.map((v) => v / weight) as [number, number, number],
      weight,
    };
  });
}

export interface Segment {
  a: V2;
  b: V2;
  /** fraction of the original energy carried */
  e: number;
  inside: boolean;
  /** true for a ray that has left the prism for good */
  exit: boolean;
}

export interface Hit {
  p: V2;
  face: number;
  e: number;
}

export interface TraceResult {
  /** path key (sequence of T/R + face) -> segment after that event */
  segs: Map<string, Segment>;
  hits: Hit[];
}

const MAX_DEPTH = 7;
const MIN_T = 0.08;
const MIN_R = 0.12;

/** Unpolarised Fresnel reflectance for incidence cosine cosi and transmission cosine cost. */
export function fresnel(n1: number, n2: number, cosi: number, cost: number): number {
  const rs = (n1 * cosi - n2 * cost) / (n1 * cosi + n2 * cost);
  const rp = (n1 * cost - n2 * cosi) / (n1 * cost + n2 * cosi);
  return (rs * rs + rp * rp) / 2;
}

function intersect(tri: Triangle, p: V2, d: V2, skip: number): { t: number; face: number } | null {
  let best: { t: number; face: number } | null = null;
  for (let i = 0; i < 3; i++) {
    if (i === skip) continue;
    const a = tri.p[i];
    const b = tri.p[(i + 1) % 3];
    const ex = b[0] - a[0];
    const ey = b[1] - a[1];
    const den = d[0] * ey - d[1] * ex;
    if (Math.abs(den) < 1e-12) continue;
    const ax = a[0] - p[0];
    const ay = a[1] - p[1];
    const t = (ax * ey - ay * ex) / den;
    const s = (ax * d[1] - ay * d[0]) / den;
    if (t > 1e-6 && s >= 0 && s <= 1 && (!best || t < best.t)) best = { t, face: i };
  }
  return best;
}

/** Trace one wavelength from src along unit dir through the prism. `far` is how far escaping rays travel. */
export function trace(tri: Triangle, src: V2, dir: V2, n: number, far: number): TraceResult {
  const segs = new Map<string, Segment>();
  const hits: Hit[] = [];

  const step = (p: V2, d: V2, e: number, inside: boolean, depth: number, key: string, skip: number) => {
    const h = intersect(tri, p, d, skip);
    if (!h) {
      segs.set(key, { a: p, b: [p[0] + d[0] * far, p[1] + d[1] * far], e, inside, exit: !inside });
      return;
    }
    const q: V2 = [p[0] + d[0] * h.t, p[1] + d[1] * h.t];
    segs.set(key, { a: p, b: q, e, inside, exit: false });
    if (depth >= MAX_DEPTH) return;
    hits.push({ p: q, face: h.face, e });

    let N = tri.n[h.face];
    let cosi = -(N[0] * d[0] + N[1] * d[1]);
    if (cosi < 0) {
      N = [-N[0], -N[1]];
      cosi = -cosi;
    }
    const n1 = inside ? n : 1;
    const n2 = inside ? 1 : n;
    const eta = n1 / n2;
    const k = 1 - eta * eta * (1 - cosi * cosi);
    const refl: V2 = [d[0] + 2 * cosi * N[0], d[1] + 2 * cosi * N[1]];
    if (k < 0) {
      // total internal reflection: all the energy stays inside
      step(q, refl, e, inside, depth + 1, `${key}R${h.face}`, h.face);
      return;
    }
    const cost = Math.sqrt(k);
    const tr: V2 = [eta * d[0] + (eta * cosi - cost) * N[0], eta * d[1] + (eta * cosi - cost) * N[1]];
    const R = fresnel(n1, n2, cosi, cost);
    if (e * (1 - R) > MIN_T) step(q, tr, e * (1 - R), !inside, depth + 1, `${key}T${h.face}`, h.face);
    if (e * R > MIN_R) step(q, refl, e * R, inside, depth + 1, `${key}R${h.face}`, h.face);
  };

  step(src, dir, 1, false, 0, "", -1);
  return { segs, hits };
}

const DEG = Math.PI / 180;

/** Incidence angle (degrees) from pointer height y in 0..1: -35 at the top, 60 in the middle, 75 at the bottom. */
export function incidenceFor(y: number): number {
  const t = Math.min(Math.max(y, 0), 1);
  return t < 0.5 ? -35 + (95 * t) / 0.5 : 60 + (15 * (t - 0.5)) / 0.5;
}

/** Where the lamp sits and points: always from the right, aimed at a point on the right face. */
export function lampFor(tri: Triangle, aimY: number, aimX: number, far: number): { src: V2; dir: V2; entry: V2 } {
  const nIn: V2 = [-tri.n[0][0], -tri.n[0][1]];
  const a = incidenceFor(aimY) * DEG;
  const c = Math.cos(a);
  const s = Math.sin(a);
  const dir: V2 = [nIn[0] * c - nIn[1] * s, nIn[0] * s + nIn[1] * c];
  const u = 0.08 + 0.84 * Math.min(Math.max(aimX, 0), 1);
  const top = tri.p[0];
  const right = tri.p[1];
  const entry: V2 = [top[0] + (right[0] - top[0]) * u, top[1] + (right[1] - top[1]) * u];
  return { src: [entry[0] - dir[0] * far, entry[1] - dir[1] * far], dir, entry };
}
