"use client";

import { useEffect, useImperativeHandle, useMemo, useRef, type Ref } from "react";
import { causeOf } from "@/lib/causes";
import { HEALTHY, paint, PRINT, SPOTS, type Change } from "@/lib/damage";

export interface PrintHandle {
  /** Change letters and colour them. `from` is the direction the damage sweeps in. */
  hit: (changes: Change[], colour: string, from: "top" | "bottom" | "anywhere") => void;
  reset: () => void;
}

interface Cell {
  ch: string;
  colour: string;
  was: string;
  wasColour: string;
  /** when this letter starts to change, on the print's own clock; -1 once it has settled */
  start: number;
}

const BLEND = 620; // ms for one letter to change
const SWEEP = 900; // ms for damage to cross the print
const FONT = 1.42; // letter height, in letter-widths
const LENS = 7; // radius of the magnifier, in letter-widths
const HEALTHY_ALPHA = 0.38; // healthy letters step back once something is damaged
const DIM_ALPHA = 0.13; // ... and more so when one cause is singled out

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2);

/**
 * A fingerprint drawn from DNA letters. Either driven by hand through `ref` (the damage demo) or painted
 * with `groups`, where each colour covers exactly its share of the letters. Hovering or dragging a finger
 * over it works like a magnifying glass. Its clock only runs while it is on screen, so nobody misses a change.
 */
export function Print({
  label,
  groups,
  focus,
  ink = "#17212b",
  tint,
  lens = true,
  instant = false,
  className = "",
  ref,
}: {
  label: string;
  groups?: [string, number][];
  /** dim every group but this one */
  focus?: string | null;
  ink?: string;
  /** one colour for every group, for prints on a dark background */
  tint?: string;
  lens?: boolean;
  /** arrive already painted, for several small prints at once */
  instant?: boolean;
  className?: string;
  ref?: Ref<PrintHandle>;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const cells = useRef<Cell[]>([]);
  const clock = useRef(0);
  const damaged = useRef(false);
  const wake = useRef<() => void>(() => {});
  const owner = useMemo(() => (groups ? paint(groups) : null), [groups]);
  const single = useRef<string | null>(null);
  const owners = useRef(owner);

  useImperativeHandle(ref, () => ({
    hit(changes, colour, from) {
      const still = calm();
      cells.current = [...cells.current]; // a new list tells the draw loop to remake its pictures
      for (const { at, to } of changes) {
        const c = cells.current[at];
        const y = SPOTS[at].y / PRINT.h;
        const wait = from === "top" ? y * SWEEP : from === "bottom" ? (1 - y) * SWEEP : Math.random() * 1500;
        cells.current[at] = {
          ch: to,
          colour,
          was: c.ch,
          wasColour: c.colour,
          start: still ? -1 : clock.current + wait + Math.random() * 220,
        };
      }
      damaged.current = true;
      wake.current();
    },
    reset() {
      const start = calm() ? -1 : clock.current;
      cells.current = cells.current.map((c, i) =>
        c.colour === ink ? c : { ch: HEALTHY[i], colour: ink, was: c.ch, wasColour: c.colour, start },
      );
      damaged.current = false;
      wake.current();
    },
  }));

  // set up once: size, magnifier and the draw loop, which sleeps whenever nothing moves or it is off screen
  useEffect(() => {
    const el = canvas.current!;
    const ctx = el.getContext("2d")!;
    if (!cells.current.length)
      cells.current = HEALTHY.map((ch) => ({ ch, colour: ink, was: ch, wasColour: ink, start: -1 }));
    const family = getComputedStyle(el).fontFamily;
    // Letters at rest are kept in two pictures, one at full strength and one for those that step back, so a
    // frame only has to draw the letters that are moving.
    const layers = [document.createElement("canvas"), document.createElement("canvas")];
    const inks = layers.map((l) => l.getContext("2d")!);
    let resting: Cell[] | null = null; // the cells the pictures were made from
    let picked: string | null = null; // the cause that is singled out right now
    let back = damaged.current ? HEALTHY_ALPHA : 1; // strength of the letters that step back
    let unit = 1;
    let dpr = 1;
    let frame = 0;
    let before = 0;
    let seen = false;
    const glass = { x: 0, y: 0, on: 0, toX: 0, toY: 0, want: 0 };

    const steppedBack = (i: number, colour: string) => (picked ? owners.current?.[i] !== picked : colour === ink);
    const put = (
      c: CanvasRenderingContext2D,
      i: number,
      ch: string,
      colour: string,
      x: number,
      y: number,
      scale: number,
    ) => {
      const u = unit * dpr;
      const cos = Math.cos(SPOTS[i].a) * scale;
      const sin = Math.sin(SPOTS[i].a) * scale;
      c.setTransform(cos, sin, -sin, cos, (x + 1) * u, (y + 1) * u);
      c.fillStyle = colour;
      c.fillText(ch, 0, 0);
    };
    const rest = (i: number) => {
      const c = cells.current[i];
      put(inks[steppedBack(i, c.colour) ? 1 : 0], i, c.ch, c.colour, SPOTS[i].x, SPOTS[i].y, 1);
    };
    const style = (c: CanvasRenderingContext2D) => {
      c.font = `700 ${FONT * unit * dpr}px ${family}`;
      c.textAlign = "center";
      c.textBaseline = "middle";
    };
    const remake = () => {
      layers.forEach((l, j) => {
        l.width = el.width; // also clears it
        l.height = el.height;
        style(inks[j]);
      });
      cells.current.forEach((c, i) => c.start < 0 && rest(i));
      resting = cells.current;
    };

    const draw = (now: number) => {
      frame = 0;
      const dt = before ? Math.min(now - before, 50) : 16;
      before = now;
      clock.current += dt;
      const still = calm();
      // the same glide at 60 and 120 frames a second
      const glide = (ms: number) => (still ? 1 : 1 - Math.exp(-dt / ms));
      let moving = false;

      glass.on += (glass.want - glass.on) * glide(110);
      glass.x += (glass.toX - glass.x) * glide(55);
      glass.y += (glass.toY - glass.y) * glide(55);
      if (Math.abs(glass.want - glass.on) > 0.004 || Math.hypot(glass.toX - glass.x, glass.toY - glass.y) > 0.02)
        moving = true;
      else glass.on = glass.want;

      // going from one singled-out cause to another, everything comes back first, then the rest steps away
      const switching = picked !== single.current;
      const aim = switching ? 1 : picked ? DIM_ALPHA : damaged.current ? HEALTHY_ALPHA : 1;
      back += (aim - back) * glide(switching ? 70 : 170);
      if (Math.abs(aim - back) > 0.01) moving = true;
      else back = aim;
      if (switching && back > 0.96) {
        back = 1;
        picked = single.current;
        resting = null;
        moving = true;
      }
      if (resting !== cells.current) remake();

      const u = unit * dpr;
      const lensOn = glass.on > 0.002;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = 1;
      ctx.clearRect(0, 0, el.width, el.height);
      ctx.save();
      const circle = () => ctx.arc((glass.x + 1) * u, (glass.y + 1) * u, LENS * u, 0, 2 * Math.PI);
      if (lensOn) {
        ctx.beginPath();
        ctx.rect(0, 0, el.width, el.height);
        circle();
        ctx.clip("evenodd");
      }
      ctx.drawImage(layers[0], 0, 0);
      ctx.globalAlpha = back;
      ctx.drawImage(layers[1], 0, 0);
      ctx.restore();

      style(ctx);
      const letter = (i: number, x: number, y: number, grow: number) => {
        const c = cells.current[i];
        const t = c.start < 0 ? 1 : (clock.current - c.start) / BLEND;
        const k = t >= 1 ? 1 : t <= 0 ? 0 : ease(t); // how far it has turned into its new self
        const scale = grow * (k > 0 && k < 1 ? 1 + 0.65 * Math.sin(Math.PI * k) : 1);
        if (k < 1) {
          ctx.globalAlpha = (1 - k) * (steppedBack(i, c.wasColour) ? back : 1);
          put(ctx, i, c.was, c.wasColour, x, y, scale);
        }
        if (k > 0) {
          ctx.globalAlpha = k * (steppedBack(i, c.colour) ? back : 1);
          put(ctx, i, c.ch, c.colour, x, y, scale);
        }
      };
      const away = (i: number) => Math.hypot(SPOTS[i].x - glass.x, SPOTS[i].y - glass.y) / LENS;
      for (let i = 0; i < SPOTS.length; i++) {
        const c = cells.current[i];
        if (c.start < 0) continue;
        if (!lensOn || away(i) >= 1) letter(i, SPOTS[i].x, SPOTS[i].y, 1);
        if (clock.current - c.start >= BLEND) {
          c.start = -1;
          rest(i);
        } else moving = true;
      }
      if (lensOn) {
        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.beginPath();
        circle();
        ctx.clip();
        for (let i = 0; i < SPOTS.length; i++) {
          const d = away(i);
          if (d > 1.15) continue;
          // a fisheye: letters near the pointer grow and make room for each other
          const f = 1.6 * glass.on;
          const push = d < 1 ? (f + 1) / (f * d + 1) : 1;
          const grow = d < 1 ? 1 + 1.15 * glass.on * (1 - d) ** 1.2 : 1;
          letter(i, glass.x + (SPOTS[i].x - glass.x) * push, glass.y + (SPOTS[i].y - glass.y) * push, grow);
        }
        ctx.restore();
      }
      if (moving) wake.current();
      else before = 0;
    };
    wake.current = () => {
      if (!frame && seen) frame = requestAnimationFrame(draw);
    };

    const size = () => {
      const w = el.clientWidth;
      if (!w) return;
      dpr = Math.min(devicePixelRatio || 1, 3);
      unit = w / (PRINT.w + 2);
      el.width = Math.round(w * dpr);
      el.height = Math.round(unit * (PRINT.h + 2) * dpr);
      resting = null;
      wake.current();
    };
    const ro = new ResizeObserver(size);
    ro.observe(el);
    const io = new IntersectionObserver(
      ([e]) => {
        seen = e.isIntersecting;
        if (seen) wake.current();
        else {
          cancelAnimationFrame(frame);
          frame = before = 0;
        }
      },
      { threshold: 0.12 },
    );
    io.observe(el);
    document.fonts.load(`700 16px ${family}`).then(() => {
      resting = null; // redraw anything made before the font arrived
      wake.current();
    });

    // when the page scrolls under a resting mouse, some browsers send a move from the same spot: ignore it
    let last = "";
    const spot = (e: PointerEvent) => `${e.clientX} ${e.clientY}`;
    const note = (e: PointerEvent) => {
      last = spot(e);
    };
    const move = (e: PointerEvent) => {
      const mouse = e.pointerType === "mouse";
      if (mouse && !matchMedia("(hover: hover)").matches) return; // a phone's stand-in for a mouse, after a tap
      if (mouse && e.type === "pointermove" && spot(e) === last) return;
      const r = el.getBoundingClientRect();
      glass.toX = (e.clientX - r.left) / unit - 1;
      glass.toY = (e.clientY - r.top) / unit - 1;
      if (glass.on < 0.05) {
        glass.x = glass.toX;
        glass.y = glass.toY;
      }
      glass.want = 1;
      wake.current();
    };
    const leave = () => {
      glass.want = 0;
      wake.current();
    };
    if (lens) {
      // on the window, so it runs after the print's own listeners
      for (const type of ["pointerdown", "pointermove"] as const) addEventListener(type, note);
      el.addEventListener("pointerdown", move);
      el.addEventListener("pointermove", move);
      for (const type of ["pointerleave", "pointercancel"] as const) el.addEventListener(type, leave);
    }
    return () => {
      ro.disconnect();
      io.disconnect();
      cancelAnimationFrame(frame);
      wake.current = () => {};
      for (const type of ["pointerdown", "pointermove"] as const) removeEventListener(type, note);
      el.removeEventListener("pointerdown", move);
      el.removeEventListener("pointermove", move);
      for (const type of ["pointerleave", "pointercancel"] as const) el.removeEventListener(type, leave);
    };
  }, [ink, lens]);

  // painted mode: letters change colour from the middle outwards
  useEffect(() => {
    owners.current = owner;
    if (!owner) return;
    const still = instant || calm();
    cells.current = cells.current.map((c, i) => {
      const colour = owner[i] === "rest" ? ink : (tint ?? causeOf(owner[i]).colour);
      if (c.colour === colour) return c;
      const d = Math.hypot(SPOTS[i].x - PRINT.w / 2, SPOTS[i].y - PRINT.h / 2);
      return { ch: c.ch, colour, was: c.ch, wasColour: c.colour, start: still ? -1 : clock.current + d * 24 };
    });
    wake.current();
  }, [owner, ink, tint, instant]);

  useEffect(() => {
    single.current = focus ?? null;
    wake.current();
  }, [focus]);

  return <canvas ref={canvas} role="img" aria-label={label} className={`print ${className}`} />;
}
