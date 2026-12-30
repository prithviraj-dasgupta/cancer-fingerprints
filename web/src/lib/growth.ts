/**
 * The timeline and geometry of the "how a tumour begins" drawing. Lengths are in cell-widths' own units,
 * with the first cell at 0, 0. Nothing here is measured from data: it is a drawing.
 */
export const FIELD = { w: 44, h: 25 };
export const CELL = 1.05; // radius of a cell
export const MARKS = [500, 1100, 1700]; // ms at which each bit of damage lands
export const START = 2700; // ms at which the damaged cell first copies itself
const DOUBLING = 820; // ms for the number of cells to double
const ROUNDS = 6;
export const TOTAL = 2 ** ROUNDS;
const GLIDE = 760; // ms for a new cell to reach its place
export const END = START + ROUNDS * DOUBLING + GLIDE;
const PACK = 1.2; // how loosely the damaged cells sit
const GOLDEN = Math.PI * (3 - Math.sqrt(5));

type Point = [number, number];
const ease = (t: number) => 1 - (1 - t) ** 3;

/** How many times the cells have doubled by now, as a smooth number. */
const doublings = (t: number) => Math.min(Math.max((t - START) / DOUBLING, 0), ROUNDS);

/** The cell that split to make this one, and when it did. */
export const parentOf = (i: number) => i - 2 ** Math.floor(Math.log2(i));
export const bornAt = (i: number) => (i === 0 ? 0 : START + DOUBLING * Math.log2(i));

/** Where a damaged cell is. A new one starts on top of its parent and slides to its own place. */
export function place(i: number, t: number): Point {
  const r = PACK * Math.sqrt(i);
  const home: Point = [r * Math.cos(i * GOLDEN), r * Math.sin(i * GOLDEN)];
  const k = (t - bornAt(i)) / GLIDE;
  if (i === 0 || k >= 1) return home;
  const [px, py] = place(parentOf(i), t);
  const e = ease(Math.max(k, 0));
  return [px + (home[0] - px) * e, py + (home[1] - py) * e];
}

export const countAt = (t: number) => {
  let n = 1;
  while (n < TOTAL && bornAt(n) < t) n++;
  return n;
};

/** Healthy neighbours are squeezed outwards but keep their size, like dough around a growing lump. */
export function push([x, y]: Point, t: number): Point {
  const r = Math.hypot(x, y);
  const lump = PACK * Math.sqrt(2 ** doublings(t)) + 1.1;
  const out = Math.sqrt(r * r + lump * lump - (PACK + 1.1) ** 2) / r;
  return [x * out, y * out];
}

/** The healthy cells: a honeycomb that fills the field, without the one in the middle. */
export const NEIGHBOURS: Point[] = (() => {
  const gap = 2.7;
  const cells: Point[] = [];
  for (let row = -6; row <= 6; row++)
    for (let col = -10; col <= 10; col++)
      if (row || col) cells.push([(col + (row % 2 ? 0.5 : 0)) * gap, row * gap * 0.866]);
  return cells;
})();
