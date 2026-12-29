"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { listen, tell, type TourSignal } from "@/lib/tour";

const SEEN = "cancer-fingerprints-tour";
const seen = () => {
  try {
    return localStorage.getItem(SEEN) !== null;
  } catch {
    return false; // storage blocked: the tour shows, and can still be skipped
  }
};
const remember = () => {
  try {
    localStorage.setItem(SEEN, "1");
  } catch {}
};

type First = "tobacco" | "uv" | "background";
const COLOUR: Record<First, string> = { tobacco: "red", uv: "orange", background: "purple" };

const PHONE = "(max-width: 55.99rem)";
const STEPS = 5;
/** What the ring points at in each step. The last step points at nothing. */
const targetOf = (step: number, first: First) =>
  [".tool-tobacco", first === "uv" ? ".tool-tobacco" : ".tool-uv", ".lab-print", ".suspects", null][step];

/**
 * A tour that teaches by doing: it asks for one tap at a time and moves on when the visitor makes it. It
 * starts by itself on a first visit, never blocks the page, and can be skipped or replayed.
 */
export default function Tour() {
  const [step, setStep] = useState<number | null>(null);
  const [first, setFirst] = useState<First>("tobacco");
  const [missed, setMissed] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [ring, setRing] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const card = useRef<HTMLElement>(null);
  const at = useRef<{ step: number | null; first: First }>({ step: null, first: "tobacco" });

  const go = useCallback((next: number, tool?: First) => {
    at.current = { step: next, first: tool ?? at.current.first };
    if (tool) setFirst(tool);
    setMissed(false);
    setLeaving(false);
    setStep(next);
  }, []);

  const end = useCallback(() => {
    remember();
    at.current.step = null;
    setLeaving(true);
  }, []);

  // first visit: start by itself, unless the visitor came for one particular tumour or is already scrolling
  useEffect(() => {
    if (seen() || new URLSearchParams(location.search).has("t") || location.hash) return;
    const id = setTimeout(() => {
      if (at.current.step === null && scrollY < 80) go(0);
    }, 900);
    return () => clearTimeout(id);
  }, [go]);

  useEffect(
    () =>
      listen((signal: TourSignal) => {
        const now = at.current;
        if (signal === "start") return go(0);
        if (now.step === null) return;
        if (signal === "next") return end();
        if (signal === "match") return go(4);
        if (signal === "miss") return setMissed(true);
        if (now.step === 0) go(1, signal);
        else if (now.step === 1 && signal !== now.first) go(2);
      }),
    [go, end],
  );

  useEffect(() => {
    if (step === null) return;
    const key = (e: KeyboardEvent) => e.key === "Escape" && end();
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, [step, end]);

  // bring the step's target into view and keep the ring around it, also when the page reflows
  const target = step === null || leaving ? null : targetOf(step, first);
  useEffect(() => {
    const root = document.documentElement;
    const tall = (card.current?.offsetHeight ?? 0) + 24;
    if (step !== null && !leaving) root.setAttribute("data-tour", String(step));
    root.style.setProperty("--tour", `${tall}px`); // what the card covers, so scrolling can clear it
    const el = target ? document.querySelector<HTMLElement>(target) : null;
    const place = () => {
      const r = el?.getBoundingClientRect();
      setRing(r?.width ? { x: r.left + scrollX - 6, y: r.top + scrollY - 6, w: r.width + 12, h: r.height + 12 } : null);
    };
    const ro = new ResizeObserver(place);
    ro.observe(document.body);
    // a wrong pick only changes the words, and the game scrolls to its own answer
    if (el && step !== null && !missed) {
      if (step === 3) {
        // show the whole game if it fits above the tour card, otherwise at least the choices
        const game = document.querySelector("#play .game");
        const needs = el.getBoundingClientRect().bottom - (game?.getBoundingClientRect().top ?? 0) + tall + 16;
        if (needs < innerHeight) game?.scrollIntoView();
        else el.scrollIntoView({ block: "end" });
      } else el.scrollIntoView({ block: "nearest" });
    }
    // on a phone the card stands in for the game's own button, so the keyboard goes there
    if (step === 4 && !leaving && matchMedia(PHONE).matches)
      card.current?.querySelector<HTMLElement>(".tour-next")?.focus({ preventScroll: true });
    return () => {
      ro.disconnect();
      root.removeAttribute("data-tour");
    };
  }, [step, target, leaving, missed]);

  if (step === null) return null;
  const other = first === "uv" ? "Smoke" : "Sunlight";
  const words = [
    "This fingerprint is made of DNA letters. Tap Smoke to damage some.",
    `The ${COLOUR[first]} letters are the damage. Now tap ${other} and compare.`,
    "See how the two left different marks? That’s how you can tell what damaged a tumour.",
    missed
      ? "Not quite. Its tall bars stand outside the grey band. Tap the other one."
      : "The black bars are the damage in a real tumour. Tap the cause whose tall bars stand in the grey band too.",
    "You matched a real tumour to its cause. Three more to go.",
  ][step];

  return (
    <>
      {ring && (
        <div
          className="tour-ring"
          aria-hidden="true"
          style={{ transform: `translate(${ring.x}px, ${ring.y}px)`, width: ring.w, height: ring.h }}
        />
      )}
      <aside
        className="tour"
        ref={card}
        data-step={step}
        aria-label="Quick tour"
        data-leaving={leaving ? "" : undefined}
        onAnimationEnd={(e) => {
          if (leaving && e.target === e.currentTarget) setStep(null);
        }}
      >
        <div aria-live="polite">
          <p key={words} className="swap">
            {words}
          </p>
        </div>
        <div className="tour-row">
          <span className="tour-dots" role="img" aria-label={`Step ${step + 1} of ${STEPS}`}>
            {Array.from({ length: STEPS }, (_, i) => (
              <i key={i} data-on={i <= step ? "" : undefined} />
            ))}
          </span>
          {step > 0 && step < 4 && (
            <button className="tour-skip" onClick={() => go(step - 1)}>
              Back
            </button>
          )}
          {step < 4 && (
            <button className="tour-skip" onClick={end}>
              Skip
            </button>
          )}
          {step === 2 && (
            <button className="tour-next" onClick={() => go(3)}>
              Next
            </button>
          )}
          {step === 4 && (
            <button className="tour-next" onClick={() => tell("next")}>
              Next tumour
            </button>
          )}
        </div>
      </aside>
    </>
  );
}

/** Starts the tour again from the top. */
export function TourButton() {
  return (
    <button
      className="tour-again"
      onClick={() => {
        scrollTo({ top: 0 });
        tell("start");
      }}
    >
      Tour
    </button>
  );
}
