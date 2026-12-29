import { describe, expect, it } from "vitest";
import gallery from "../../public/gallery.json";
import { CAUSES, verdict } from "./causes";
import type { Gallery } from "./types";

const g = gallery as unknown as Gallery;

describe("verdict", () => {
  it("says mostly, or a mix, depending on the shares", () => {
    expect(
      verdict([
        ["tobacco", 0.73],
        ["background", 0.15],
      ]),
    ).toBe("Mostly matches tobacco smoke.");
    expect(
      verdict([
        ["uv", 0.45],
        ["background", 0.3],
      ]),
    ).toBe("A mix. The biggest part matches sunlight.");
    expect(
      verdict([
        ["apobec", 0.45],
        ["tobacco", 0.4],
      ]),
    ).toMatch(/^A mix, led by/);
  });
  it("covers every group, never claims a cause, and keeps the uncertain ones uncertain", () => {
    for (const k of g.groupOrder) {
      expect(CAUSES[k]).toBeDefined();
      expect(verdict([[k, 1]])).not.toMatch(/undefined|caused by/);
    }
    expect(verdict([["background", 1]])).toMatch(/unexplained/);
    expect(verdict([["ros", 1]])).toMatch(/theory/);
  });
});
