import { describe, expect, it } from "vitest";
import { SUB_COLOURS, SUB_ORDER } from "../../lib/palette";
import { buildPalette, cauchy, classOf, fresnel, incidenceFor, lampFor, layoutTriangle, trace } from "./optics";

describe("prism optics", () => {
  const tri = layoutTriangle(500, 400, 300);

  it("lays out an equilateral triangle with outward normals", () => {
    const [a, b, c] = tri.p;
    const d = (p: number[], q: number[]) => Math.hypot(p[0] - q[0], p[1] - q[1]);
    expect(d(a, b)).toBeCloseTo(300, 6);
    expect(d(b, c)).toBeCloseTo(300, 6);
    expect(d(c, a)).toBeCloseTo(300, 6);
    expect(tri.n[1][1]).toBeCloseTo(1, 6); // base faces down (y down)
    expect(tri.n[0][0]).toBeGreaterThan(0); // right face faces right
  });

  it("disperses: violet bends more than red", () => {
    expect(cauchy(410)).toBeGreaterThan(cauchy(695));
  });

  it("white-balances the core lines so all wavelengths add up to white", () => {
    const pal = buildPalette();
    const sum = [0, 0, 0];
    for (const w of pal) for (let k = 0; k < 3; k++) sum[k] += w.core[k] * w.weight;
    for (const s of sum) expect(s).toBeCloseTo(1, 9);
  });

  it("paints the rainbow as the six substitution classes, in chart order and colours", () => {
    const pal = buildPalette();
    const seen = pal.map((_, i) => classOf(i)).filter((c, i, a) => i === 0 || c !== a[i - 1]);
    expect(seen).toEqual([...SUB_ORDER]);
    for (const [i, w] of pal.entries()) {
      const hex = "#" + w.vivid.map((v) => Math.round(v * 255).toString(16).padStart(2, "0")).join("");
      expect(hex).toBe(SUB_COLOURS[classOf(i)]);
    }
  });

  it("gives about 4% reflectance at normal incidence for n = 1.5", () => {
    expect(fresnel(1, 1.5, 1, 1)).toBeCloseTo(0.04, 3);
  });

  it("maps pointer height to the documented incidence angles", () => {
    expect(incidenceFor(0)).toBeCloseTo(-35);
    expect(incidenceFor(0.5)).toBeCloseTo(60);
    expect(incidenceFor(1)).toBeCloseTo(75);
  });

  it("always lights the prism from the right and sends coloured light back out", () => {
    for (const y of [0, 0.25, 0.5, 0.75, 1]) {
      for (const x of [0, 0.5, 1]) {
        const lamp = lampFor(tri, y, x, 3000);
        expect(lamp.src[0]).toBeGreaterThan(lamp.entry[0]);
        const r = trace(tri, lamp.src, lamp.dir, cauchy(550), 3000);
        expect(r.segs.has("")).toBe(true);
        expect(r.hits.length).toBeGreaterThan(0);
      }
    }
    const lamp = lampFor(tri, 0.5, 0.5, 3000);
    const r = trace(tri, lamp.src, lamp.dir, cauchy(550), 3000);
    expect([...r.segs.values()].some((s) => s.exit)).toBe(true);
  });
});
