import { describe, expect, it } from "vitest";
import { bornAt, CELL, countAt, END, FIELD, NEIGHBOURS, parentOf, place, push, START, TOTAL } from "./growth";

describe("the growing tumour", () => {
  it("starts as one cell and doubles until all are there", () => {
    expect(countAt(0)).toBe(1);
    expect(countAt(START)).toBe(1);
    expect(countAt(END)).toBe(TOTAL);
  });

  it("makes every cell from one that already exists", () => {
    for (let i = 1; i < TOTAL; i++) {
      expect(parentOf(i)).toBeLessThan(i);
      expect(bornAt(parentOf(i))).toBeLessThan(bornAt(i));
      const [x, y] = place(i, bornAt(i));
      const [px, py] = place(parentOf(i), bornAt(i));
      expect(Math.hypot(x - px, y - py)).toBeLessThan(1e-9);
    }
  });

  it("keeps the tumour inside the picture and apart from its neighbours", () => {
    const edge = Math.max(...Array.from({ length: TOTAL }, (_, i) => Math.hypot(...place(i, END)))) + CELL;
    expect(edge).toBeLessThan(FIELD.h / 2);
    for (const cell of NEIGHBOURS) expect(Math.hypot(...push(cell, END))).toBeGreaterThan(edge);
  });

  it("leaves the neighbours alone before the first copy", () => {
    expect(push([2.7, 0], 0)[0]).toBeCloseTo(2.7);
  });
});
