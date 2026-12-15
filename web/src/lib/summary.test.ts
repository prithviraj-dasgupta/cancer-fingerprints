import { describe, expect, it } from "vitest";
import gallery from "../../public/gallery.json";
import parity from "./__fixtures__/report_parity.json";
import { LAYMAN, percentileBelow, round5, roundHalfEven, summarise } from "./summary";
import type { Gallery } from "./types";

const g = gallery as unknown as Gallery;

describe("rounding matches Python's round()", () => {
  it("rounds halves to even", () => {
    expect([0.5, 1.5, 2.5, 3.5, -0.5].map(roundHalfEven)).toEqual([0, 2, 2, 4, -0]);
  });
  it("rounds to the nearest 5%", () => {
    expect(round5(0.5024)).toBe(50);
    expect(round5(0.125)).toBe(10); // 100*0.125/5 = 2.5 -> 2 (half to even)
  });
});

describe("summary matches the Python report (fingerprints.explain.build_report)", () => {
  it.each(parity.map((p, i) => [i, p] as const))("fixture %i", (_i, p) => {
    const s = summarise(p.f as unknown as Record<string, number>, p.n, p.cos, g);
    expect(s.headline).toBe(p.headline);
    const got = Object.fromEntries(s.groups);
    expect(Object.keys(got).sort()).toEqual(Object.keys(p.groups).sort());
    for (const [k, v] of Object.entries(p.groups)) expect(got[k]).toBeCloseTo(v, 9);
    expect(s.unknownFraction).toBeCloseTo(p.unknown, 9);
    expect(s.lowConfidence).toBe(p.lowConfidence);
  });
});

describe("gallery data", () => {
  it("has the cohort sizes reported in the README", () => {
    const n = (t: string, tag: string) =>
      g.tumours.filter((x) => g.cohorts[x.c].project === t && x.tag === tag).length;
    expect(n("TCGA-LUAD", "never")).toBe(33);
    expect(n("TCGA-LUAD", "smoker")).toBe(273);
    expect(g.tumours.filter((x) => g.cohorts[x.c].project === "TCGA-SKCM")).toHaveLength(417);
    const msi = g.tumours.filter((x) => x.tag === "MSI").length;
    const mss = g.tumours.filter((x) => x.tag === "MSS").length;
    expect([msi, mss]).toEqual([80, 329 + 129]);
  });
  it("every profile has 96 channels and matches its SNV count", () => {
    expect(g.channels).toHaveLength(96);
    for (const t of g.tumours) {
      expect(t.s).toHaveLength(96);
      expect(t.s.reduce((a, b) => a + b, 0)).toBe(t.n);
      expect(t.n).toBeGreaterThanOrEqual(50);
    }
  });
  it("signature shares add to 1 and every signature is mapped", () => {
    for (const t of g.tumours) {
      expect(Object.values(t.f).reduce((a, b) => a + b, 0)).toBeCloseTo(1, 2);
      for (const sig of Object.keys(t.f)) expect(g.signatures[sig]).toBeDefined();
    }
  });
  it("contains no signature matrix (COSMIC reference data must not be published, D1)", () => {
    const keys = Object.keys(g).sort();
    expect(keys).toEqual(
      ["channels", "cohorts", "groupOrder", "groups", "signatures", "tumours", "validation"].sort(),
    );
    for (const info of Object.values(g.signatures)) {
      expect(Object.keys(info).sort()).toEqual(["group", "page", "plain", "status"]);
    }
  });
  it("has a plain-English line for every group", () => {
    for (const k of g.groupOrder) expect(LAYMAN[k]).toBeTruthy();
  });
});

describe("percentileBelow", () => {
  it("counts strictly lower values", () => {
    expect(percentileBelow([1, 2, 3, 4], 3)).toBe(0.5);
    expect(percentileBelow([], 3)).toBe(0);
  });
});

import { bowelDots, lungDots, melanomaDots } from "./findings";

describe("numbers quoted on the page come from the data", () => {
  it("never-smokers with a tobacco share above 25% (README: 11 of 33)", () => {
    const l = lungDots(g);
    expect([l.neverHigh, l.neverN]).toEqual([11, 33]);
  });
  it("melanomas at or below 50% UV (README: 22 of 417)", () => {
    const m = melanomaDots(g);
    expect([m.filter((d) => d.x <= 0.5).length, m.length]).toEqual([22, 417]);
  });
  it("bowel dots split into 80 MSI and 458 MSS", () => {
    const b = bowelDots(g);
    expect([b.filter((d) => d.row === 0).length, b.filter((d) => d.row === 1).length]).toEqual([80, 458]);
  });
});
