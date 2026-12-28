"use client";

import { useLayoutEffect, useRef, type ReactNode, type RefObject } from "react";

/*
 * Scroll-triggered motion with no extra dependency. Server HTML always shows the final state, so
 * there is no hydration mismatch and no-JS or reduced-motion visitors see real content at once.
 * On the client we mark the element data-armed (CSS hides or rewinds it), then data-run when it
 * first scrolls into view (CSS plays the transition). Only transform and opacity move: no layout shift.
 */
export function useRunOnView(ref: RefObject<HTMLElement | null>, onRun?: (el: HTMLElement) => void, margin = "-10%") {
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    el.dataset.armed = "";
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        void el.offsetWidth; // commit the rewound state so the transition has a start point
        el.dataset.run = "";
        onRun?.(el);
      },
      { rootMargin: `0px 0px ${margin} 0px` },
    );
    io.observe(el);
    return () => io.disconnect();
    // onRun is a plain callback from the caller; re-running on its identity would replay the motion
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ref, margin]);
}

const DIGITS = "0123456789".split("");

/** A number whose digits roll into place. Screen readers get the real text once. */
export function Odometer({ value }: { value: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  // start as soon as it is on screen: a number still waiting to roll reads as a real 0%
  useRunOnView(ref, undefined, "0px");
  const chars = value.split("");
  return (
    <span ref={ref} className="odo">
      <span className="sr-only">{value}</span>
      <span aria-hidden="true">
        <span className="odo-size">{value}</span>
        <span className="odo-roll">
          {chars.map((c, i) =>
            /\d/.test(c) ? (
              <span key={i} className="odo-col">
                <span
                  className="odo-stack"
                  style={{ "--d": c, "--i": chars.length - i } as React.CSSProperties}
                >
                  {DIGITS.map((d) => (
                    <span key={d}>{d}</span>
                  ))}
                </span>
              </span>
            ) : (
              <span key={i}>{c}</span>
            ),
          )}
        </span>
      </span>
    </span>
  );
}

/** A group whose children fade and rise into place one after another, once, when it scrolls into view. */
export function Stagger({
  as = "div",
  className,
  children,
}: {
  as?: "div" | "ol" | "ul" | "dl";
  className?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLElement>(null);
  useRunOnView(ref);
  const Tag = as as "div";
  return (
    <Tag ref={ref as RefObject<HTMLDivElement>} className={`stagger ${className ?? ""}`}>
      {children}
    </Tag>
  );
}

/** A section heading that fades and rises into place once. */
export function RevealHeading({ className, children }: { className?: string; children: ReactNode }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useRunOnView(ref);
  return (
    <h2 ref={ref} className={`reveal ${className ?? ""}`}>
      {children}
    </h2>
  );
}

// lowercase bases are about as wide as the letters they stand in for, so the scramble never overlaps
const BASES = "acgt";
const DECODE_MS = 700;

/**
 * A heading whose letters scramble through the DNA bases a/c/g/t and resolve left to right. Screen
 * readers and search get the plain text; what is drawn is an aria-hidden copy with one box per
 * letter, so the scramble never re-flows the line and there is no hand-over jump at the end.
 */
export function DecodeHeading({ className, text }: { className?: string; text: string }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useRunOnView(ref, (el) => {
    const fakes = Array.from(el.querySelectorAll<HTMLElement>(".dc"));
    const start = performance.now();
    const step = (now: number) => {
      const t = now - start;
      let busy = false;
      fakes.forEach((f, i) => {
        // each letter resolves at its share of the run, after a short all-scrambled lead-in
        const at = 120 + (i / fakes.length) * (DECODE_MS - 180);
        if (t < at) {
          busy = true;
          f.dataset.s = BASES[Math.floor(Math.random() * 4)];
        } else delete f.dataset.s;
      });
      if (busy && t < DECODE_MS) requestAnimationFrame(step);
      else fakes.forEach((f) => delete f.dataset.s);
    };
    requestAnimationFrame(step);
  });
  return (
    <h2 ref={ref} className={className}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {text.split(/(\s+)/).map((word, w) =>
          /^\s+$/.test(word) ? (
            word
          ) : (
            <span key={w} className="whitespace-nowrap">
              {word.split("").map((c, i) =>
                /[A-Za-z]/.test(c) ? (
                  <span key={i} className="dc">
                    {c}
                  </span>
                ) : (
                  c
                ),
              )}
            </span>
          ),
        )}
      </span>
    </h2>
  );
}
