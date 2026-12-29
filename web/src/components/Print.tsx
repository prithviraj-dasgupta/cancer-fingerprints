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
  /** when this letter flips, in ms; -1 once it has settled */
  at: number;
}

const FLIP = 420;
const FONT = 1.42; // letter height, in letter-widths
const LENS = 7; // radius of the magnifier, in letter-widths

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * A fingerprint drawn from DNA letters. Either driven by hand through `ref` (the damage demo) or painted
 * with `groups`, where each colour covers exactly its share of the letters. Hovering or dragging a finger
 * over it works like a magnifying glass.
 */
export function Print({
  label,
  groups,
  focus,
  ink = "#0a0a0a",
  tint,
  lens = true,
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
  className?: string;
  ref?: Ref<PrintHandle>;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const cells = useRef<Cell[]>([]);
  const wake = useRef<() => void>(() => {});
  const owner = useMemo(() => (groups ? paint(groups) : null), [groups]);
  const painted = Boolean(groups);
  const dim = useRef<(i: number) => boolean>(() => false);

  useImperativeHandle(ref, () => ({
    hit(changes, colour, from) {
      const now = performance.now();
      const still = calm();
      for (const { at, to } of changes) {
        const c = cells.current[at];
        const y = SPOTS[at].y / PRINT.h;
        const wait = from === "top" ? y * 750 : from === "bottom" ? (1 - y) * 750 : Math.random() * 1400;
        cells.current[at] = {
          ch: to,
          colour,
          was: c.ch,
          wasColour: c.colour,
          at: still ? -1 : now + wait + Math.random() * 140,
        };
      }
      wake.current();
    },
    reset() {
      const now = calm() ? -1 : performance.now();
      cells.current = cells.current.map((c, i) =>
        c.colour === ink ? c : { ch: HEALTHY[i], colour: ink, was: c.ch, wasColour: c.colour, at: now },
      );
      wake.current();
    },
  }));

  // set up once: size, magnifier and the draw loop, which sleeps whenever nothing is moving
  useEffect(() => {
    const el = canvas.current!;
    const ctx = el.getContext("2d")!;
    if (!cells.current.length)
      cells.current = HEALTHY.map((ch) => ({ ch, colour: ink, was: ch, wasColour: ink, at: -1 }));
    const family = getComputedStyle(el).fontFamily;
    let unit = 1;
    let dpr = 1;
    let frame = 0;
    const glass = { x: 0, y: 0, on: 0, want: 0 };

    const draw = (now: number) => {
      frame = 0;
      let moving = false;
      glass.on += (glass.want - glass.on) * (calm() ? 1 : 0.22);
      if (Math.abs(glass.want - glass.on) > 0.01) moving = true;
      else glass.on = glass.want;
      const u = unit * dpr;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, el.width, el.height);
      ctx.font = `700 ${FONT * u}px ${family}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      // once something is damaged, the healthy letters step back so the marks stand out
      const marked = !painted && cells.current.some((c) => c.colour !== ink);
      SPOTS.forEach((s, i) => {
        const c = cells.current[i];
        let scale = 1;
        let old = false;
        if (c.at >= 0) {
          const t = (now - c.at) / FLIP;
          if (t >= 1) c.at = -1;
          else {
            moving = true;
            old = t < 0.3;
            if (t > 0) scale = 1 + 0.9 * Math.sin(Math.PI * Math.min(t, 1));
          }
        }
        let { x, y } = s;
        if (glass.on > 0) {
          const dx = x - glass.x;
          const dy = y - glass.y;
          const d = Math.hypot(dx, dy) / LENS;
          if (d < 1) {
            // a fisheye: letters near the pointer grow and make room for each other
            const k = 1.6 * glass.on;
            const push = ((k + 1) * d) / (k * d + 1) / (d || 1);
            x = glass.x + dx * push;
            y = glass.y + dy * push;
            scale *= 1 + 1.15 * glass.on * (1 - d) ** 1.2;
          }
        }
        const cos = Math.cos(s.a) * scale;
        const sin = Math.sin(s.a) * scale;
        ctx.setTransform(cos, sin, -sin, cos, (x + 1) * u, (y + 1) * u);
        ctx.fillStyle = old ? c.wasColour : c.colour;
        ctx.globalAlpha = dim.current(i) ? 0.13 : marked && c.colour === ink ? 0.38 : 1;
        ctx.fillText(old ? c.was : c.ch, 0, 0);
      });
      ctx.globalAlpha = 1;
      if (moving) wake.current();
    };
    wake.current = () => {
      if (!frame) frame = requestAnimationFrame(draw);
    };

    const size = () => {
      dpr = Math.min(devicePixelRatio || 1, 3);
      const w = el.clientWidth;
      unit = w / (PRINT.w + 2);
      el.width = Math.round(w * dpr);
      el.height = Math.round(unit * (PRINT.h + 2) * dpr);
      wake.current();
    };
    const ro = new ResizeObserver(size);
    ro.observe(el);
    document.fonts.load(`700 16px ${family}`).then(() => wake.current());

    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      glass.x = (e.clientX - r.left) / unit - 1;
      glass.y = (e.clientY - r.top) / unit - 1;
      glass.want = 1;
      wake.current();
    };
    const leave = () => {
      glass.want = 0;
      wake.current();
    };
    if (lens) {
      el.addEventListener("pointerdown", move);
      el.addEventListener("pointermove", move);
      for (const type of ["pointerleave", "pointercancel"] as const) el.addEventListener(type, leave);
    }
    return () => {
      ro.disconnect();
      cancelAnimationFrame(frame);
      wake.current = () => {};
      el.removeEventListener("pointerdown", move);
      el.removeEventListener("pointermove", move);
      for (const type of ["pointerleave", "pointercancel"] as const) el.removeEventListener(type, leave);
    };
  }, [ink, lens, painted]);

  // painted mode: letters change colour from the middle outwards
  useEffect(() => {
    if (!owner) return;
    const now = performance.now();
    const still = calm();
    cells.current = cells.current.map((c, i) => {
      const colour = owner[i] === "rest" ? ink : (tint ?? causeOf(owner[i]).colour);
      if (c.colour === colour) return c;
      const d = Math.hypot(SPOTS[i].x - PRINT.w / 2, SPOTS[i].y - PRINT.h / 2);
      return { ch: c.ch, colour, was: c.ch, wasColour: c.colour, at: still ? -1 : now + d * 18 };
    });
    wake.current();
  }, [owner, ink, tint]);

  useEffect(() => {
    dim.current = (i) => Boolean(focus && owner && owner[i] !== focus);
    wake.current();
  }, [focus, owner]);

  return <canvas ref={canvas} role="img" aria-label={label} className={`print ${className}`} />;
}
