import { describe, expect, it } from "vitest";
import gallery from "../../public/gallery.json";
import { SUB_ORDER } from "./palette";
import { plotOrder } from "./spectrum";

describe("plotOrder", () => {
  const channels = gallery.channels;
  const ordered = plotOrder(channels).map((i) => channels[i]);

  it("keeps all 96 channels, once each", () => {
    expect(new Set(ordered).size).toBe(96);
    expect([...ordered].sort()).toEqual([...channels].sort());
  });

  it("puts 16 bars of one letter change under each of the six headers", () => {
    SUB_ORDER.forEach((sub, b) => {
      expect(new Set(ordered.slice(b * 16, b * 16 + 16).map((c) => c.slice(2, 5)))).toEqual(new Set([sub]));
    });
  });

  it("runs 5' base then 3' base inside a block", () => {
    expect(ordered.slice(0, 5)).toEqual(["A[C>A]A", "A[C>A]C", "A[C>A]G", "A[C>A]T", "C[C>A]A"]);
  });
});
