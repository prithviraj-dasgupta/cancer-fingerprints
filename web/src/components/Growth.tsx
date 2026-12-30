"use client";

import { useEffect, useRef } from "react";
import { causeOf } from "@/lib/causes";
import { CELL, countAt, END, FIELD, MARKS, NEIGHBOURS, place, push, START, TOTAL } from "@/lib/growth";

const DAMAGE = ["tobacco", "background", "tobacco"].map((k) => causeOf(k).colour);
const SPOT = [
  [-0.38, -0.3],
  [0.42, -0.12],
  [-0.06, 0.45],
];
const SIDES = 12;
const RING = Array.from({ length: SIDES }, (_, i) => {
  const a = (2 * Math.PI * i) / SIDES;
  return [1.03 * CELL * Math.cos(a), 1.03 * CELL * Math.sin(a)];
});

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const stage = (t: number) =>
  t < MARKS[0] ? "Healthy cells" : t < START ? "Damage builds up" : t < END ? "The cell copies itself" : "A tumour";

/**
 * One damaged cell copies itself, damage and all, until it is a lump that squeezes its neighbours. Plays once
 * when it comes into view, waits while it is off screen, and rests on its last picture. With reduced motion
 * only that last picture is shown.
 */
export function Growth() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const says = useRef<HTMLElement>(null);
  const count = useRef<HTMLSpanElement>(null);
  const replay = useRef<() => void>(() => {});

  useEffect(() => {
    const el = canvas.current!;
    const ctx = el.getContext("2d")!;
    const css = getComputedStyle(el);
    const [ink, edge, card] = ["--ink", "--edge", "--card"].map((v) => css.getPropertyValue(v).trim());
    let t = calm() ? END : 0;
    let frame = 0;
    let before = 0;
    let seen = false;
    let u = 1;

    const paint = () => {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, el.width, el.height);
      ctx.setTransform(u, 0, 0, u, el.width / 2, el.height / 2);

      ctx.strokeStyle = edge;
      ctx.fillStyle = edge;
      ctx.lineWidth = 0.09;
      ctx.globalAlpha = 0.75;
      ctx.beginPath();
      for (const [x, y] of NEIGHBOURS) {
        const [mx, my] = push([x, y], t);
        if (Math.abs(mx) > FIELD.w / 2 + 3 || Math.abs(my) > FIELD.h / 2 + 3) continue; // out of the picture
        // the ring's corners pull a smooth curve through the points halfway between them
        const ring = RING.map(([dx, dy]) => push([x + dx, y + dy], t));
        for (let i = 0; i <= SIDES; i++) {
          const [a, b] = ring[i % SIDES];
          const [c, d] = ring[(i + 1) % SIDES];
          if (i) ctx.quadraticCurveTo(a, b, (a + c) / 2, (b + d) / 2);
          else ctx.moveTo((a + c) / 2, (b + d) / 2);
        }
      }
      ctx.stroke();
      ctx.globalAlpha = 1;

      ctx.strokeStyle = ink;
      ctx.lineWidth = 0.13;
      // newest first, so that a new cell slides out from under its parent
      for (let i = countAt(t) - 1; i >= 0; i--) {
        const [x, y] = place(i, t);
        ctx.fillStyle = card;
        ctx.beginPath();
        ctx.arc(x, y, CELL, 0, 2 * Math.PI);
        ctx.fill();
        ctx.stroke();
        MARKS.forEach((at, m) => {
          const k = Math.min(Math.max((t - at) / 320, 0), 1);
          if (!k) return;
          ctx.fillStyle = DAMAGE[m];
          ctx.beginPath();
          // lands a little too big, then settles
          ctx.arc(x + SPOT[m][0], y + SPOT[m][1], 0.24 * k * (1 + 1.4 * Math.sin(Math.PI * k)), 0, 2 * Math.PI);
          ctx.fill();
        });
      }
      says.current!.textContent = stage(t);
      const n = countAt(t);
      count.current!.textContent = t < MARKS[0] ? "" : `${n} damaged ${n === 1 ? "cell" : "cells"}`;
    };
    const step = (now: number) => {
      frame = 0;
      t = Math.min(t + (before ? Math.min(now - before, 50) : 16), END);
      before = now;
      paint();
      run();
    };
    const run = () => {
      if (!frame && seen && t < END) frame = requestAnimationFrame(step);
    };
    replay.current = () => {
      t = calm() ? END : 0;
      before = 0;
      paint();
      run();
    };

    const ro = new ResizeObserver(() => {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      el.width = Math.round(el.clientWidth * dpr);
      el.height = Math.round(el.clientHeight * dpr);
      u = el.width / FIELD.w;
      paint();
    });
    ro.observe(el);
    const io = new IntersectionObserver(
      ([e]) => {
        seen = e.isIntersecting;
        before = 0;
        if (seen) run();
        else {
          cancelAnimationFrame(frame);
          frame = 0;
        }
      },
      { threshold: 0.6 },
    );
    io.observe(el);
    return () => {
      ro.disconnect();
      io.disconnect();
      cancelAnimationFrame(frame);
      replay.current = () => {};
    };
  }, []);

  return (
    <figure className="growth card">
      <p className="card-top" aria-hidden="true">
        <b ref={says}>Healthy cells</b>
        <span ref={count} />
      </p>
      <canvas
        ref={canvas}
        role="img"
        aria-label={`A drawing of healthy cells. One gets damaged, then copies itself until ${TOTAL} cells with the same damage form a lump.`}
      />
      <figcaption>
        Each new cell copies the damage, so the tumour carries the marks of what damaged it.{" "}
        <button className="link" onClick={() => replay.current()}>
          Watch again
        </button>
      </figcaption>
    </figure>
  );
}
