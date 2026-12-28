import { describe, expect, it } from "vitest";
import gallery from "../../public/gallery.json";
import { examplesOf, openableCount, poolOf, PRESETS } from "./presets";
import { leadLine, summarise } from "./summary";
import type { Gallery } from "./types";

const g = gallery as unknown as Gallery;
const preset = (key: string) => PRESETS.find((p) => p.key === key)!;

describe("tab examples", () => {
  it.each(PRESETS.map((p) => [p.key, p] as const))("%s has several, none with a warning", (_k, p) => {
    const xs = examplesOf(p, g);
    expect(xs.length).toBeGreaterThanOrEqual(5);
    for (const t of xs) expect(summarise(t.f, t.n, t.cos, g).lowConfidence).toBe(false);
  });
  it("never-smoker examples are not led by tobacco, smoker examples are", () => {
    const top = (key: string) =>
      new Set(examplesOf(preset(key), g).map((t) => summarise(t.f, t.n, t.cos, g).groups[0][0]));
    expect(top("lung-never")).toEqual(new Set(["apobec"]));
    expect(top("lung-smoker")).toEqual(new Set(["tobacco"]));
  });
  it("the count on the page is what the tabs can open", () => {
    expect(openableCount(g)).toBe(1641);
    expect(PRESETS.reduce((n, p) => n + poolOf(p, g).length, 0)).toBe(1641);
  });
});

describe("leadLine", () => {
  it("says mostly, mainly or a mix, depending on the shares", () => {
    expect(leadLine([["tobacco", 0.73], ["background", 0.15]])).toBe("Mostly consistent with tobacco smoking");
    expect(leadLine([["uv", 0.45], ["background", 0.3]])).toBe("Largest share consistent with UV light");
    expect(leadLine([["apobec", 0.45], ["tobacco", 0.4]])).toBe(
      "A mix, led by APOBEC enzyme activity and tobacco smoking",
    );
  });
  it("covers every group and never claims a cause", () => {
    for (const k of g.groupOrder) {
      const line = leadLine([[k, 1]]);
      expect(line).not.toContain("undefined");
      expect(line).not.toMatch(/caused by/);
    }
    expect(leadLine([["background", 1]])).toMatch(/unknown/);
    expect(leadLine([["ros", 1]])).toMatch(/proposed/);
  });
});
