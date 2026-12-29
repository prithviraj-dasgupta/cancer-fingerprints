import { describe, expect, it } from "vitest";
import gallery from "../../public/gallery.json";
import { channelIndex, damage, HEALTHY, paint, rng, SPOTS, topSwap } from "./damage";
import { cases, clearTumours, references, ROUNDS, tallBars } from "./references";
import { plotOrder } from "./spectrum";
import type { Gallery } from "./types";

const g = gallery as unknown as Gallery;
const refs = references(g);

describe("the damage demo", () => {
  it("numbers the 96 channels the same way as the charts", () => {
    plotOrder(g.channels).forEach((i, at) => {
      const ch = g.channels[i]; // A[C>T]G
      expect(channelIndex(ch[0], ch[2], ch[4], ch[6])).toBe(at);
    });
  });
  it("makes the swaps the text on the page describes", () => {
    for (let seed = 0; seed < 20; seed++) {
      const swap = (k: keyof typeof refs, n: number) => topSwap(damage(refs[k], n, new Set(), rng(seed)));
      expect(swap("tobacco", 105)).toMatchObject({ from: "C", to: "A" });
      const sun = swap("uv", 130);
      expect(sun).toMatchObject({ from: "C", to: "T" });
      expect(sun.share).toBeGreaterThan(0.75);
    }
  });
  it("changes each letter once, always to a different letter, and skips the ones already changed", () => {
    const first = damage(refs.uv, 130, new Set(), rng(1));
    expect(first).toHaveLength(130);
    const taken = new Set(first.map((c) => c.at));
    expect(taken.size).toBe(130);
    for (const c of first) expect(c.to).not.toBe(HEALTHY[c.at]);
    for (const c of damage(refs.tobacco, 105, taken, rng(2))) expect(taken.has(c.at)).toBe(false);
  });
});

describe("painted prints", () => {
  it("cover exactly each cause's share", () => {
    const p = paint([
      ["tobacco", 0.73],
      ["background", 0.27],
    ]);
    expect(p).toHaveLength(SPOTS.length);
    expect(p.filter((k) => k === "tobacco").length / SPOTS.length).toBeCloseTo(0.73, 2);
    expect(p.every(Boolean)).toBe(true);
  });
});

const cosine = (a: number[], b: number[]) => {
  const dot = (x: number[], y: number[]) => x.reduce((s, v, i) => s + v * y[i], 0);
  return dot(a, b) / Math.sqrt(dot(a, a) * dot(b, b));
};

describe("the matching game", () => {
  const rounds = cases(g);
  it("averages at least 20 clear tumours for each suspect", () => {
    for (const k of ["tobacco", "uv", "mmr", "background"] as const)
      expect(clearTumours(g, k).length).toBeGreaterThanOrEqual(20);
  });
  it("is fair: the right suspect is clearly the closest, and nothing fits in the last round", () => {
    rounds.forEach((round, r) => {
      expect(round.length).toBeGreaterThanOrEqual(3);
      for (const c of round) {
        const fit = (["tobacco", "uv", "mmr"] as const)
          .map((k) => ({ k, cos: cosine(c.pattern, refs[k]) }))
          .sort((a, b) => b.cos - a.cos);
        if (ROUNDS[r].answer === "none") expect(fit[0].cos).toBeLessThan(0.75);
        else {
          expect(fit[0].k).toBe(ROUNDS[r].answer);
          expect(fit[0].cos).toBeGreaterThan(0.85);
          expect(fit[0].cos - fit[1].cos).toBeGreaterThan(0.2);
        }
      }
    });
  });
  it("has an honest warm-up: sunlight's tall bars stand in the grey band and smoke's stand left of it", () => {
    for (const c of rounds[0]) {
      const [from, to] = tallBars(c.pattern);
      expect(to - from).toBeLessThan(16);
      const [sunFrom, sunTo] = tallBars(refs.uv);
      expect(sunFrom).toBeGreaterThanOrEqual(from);
      expect(sunTo).toBeLessThanOrEqual(to);
      const tallest = refs.tobacco.map((v, i) => [v, i]).sort((a, b) => b[0] - a[0]);
      for (const [, at] of tallest.slice(0, 8)) expect(at).toBeLessThan(from);
    }
  });
});
