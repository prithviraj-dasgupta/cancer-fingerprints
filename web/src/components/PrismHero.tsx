"use client";

import { useEffect, useRef, useState } from "react";
import { SUB_COLOURS, SUB_ORDER } from "@/lib/palette";
import { Logo } from "./Logo";

export interface HeroTab {
  label: string;
  text: string;
  /** Explorer preset to open when the arrow is pressed */
  preset?: string;
  /** show a copy button instead of an arrow */
  copy?: boolean;
}

/** Where the live 3D prism runs: a precise pointer and a wide screen. Everything else gets the still. */
const LIVE_QUERY = "(pointer: fine) and (min-width: 820px)";
const BLANK = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";

const NAV = [
  { href: "#explore", label: "Explore" },
  { href: "#findings", label: "What it found" },
  { href: "#how", label: "How it works" },
  { href: "#limits", label: "Limits" },
];

export default function PrismHero({ tabs, repo }: { tabs: HeroTab[]; repo: string }) {
  const stage = useRef<HTMLDivElement>(null);
  const gl = useRef<HTMLCanvasElement>(null);
  const fx = useRef<HTMLCanvasElement>(null);
  const copyRef = useRef<HTMLDivElement>(null);
  const stillRef = useRef<HTMLDivElement>(null);
  // Phones and tablets get a pre-rendered still instead of the live 3D scene (see LIVE_QUERY)
  const [still, setStill] = useState(false);
  const [active, setActive] = useState(0);
  const [shown, setShown] = useState(0);
  const [swap, setSwap] = useState(false);
  const [done, setDone] = useState(false);
  const [menu, setMenu] = useState(false);
  // iPhones only send tilt readings after the visitor taps to allow it; other phones send them straight away
  const [askTilt, setAskTilt] = useState(false);

  useEffect(() => {
    const DOE = window.DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> } | undefined;
    const touch = window.matchMedia("(pointer: coarse)").matches;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // a client-only capability check, so it has to run after hydration
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (touch && !reduced && typeof DOE?.requestPermission === "function") setAskTilt(true);
  }, []);

  // Still mode: tilting the phone shifts the picture a little (transform only, so the GPU does it all)
  useEffect(() => {
    const el = stillRef.current;
    if (!still || !el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let base: [number, number] | null = null;
    let target = [0, 0];
    const cur = [0, 0];
    let raf = 0;
    const tick = () => {
      raf = 0;
      cur[0] += (target[0] - cur[0]) * 0.12;
      cur[1] += (target[1] - cur[1]) * 0.12;
      el.style.transform = `translate3d(${cur[0].toFixed(2)}px, ${cur[1].toFixed(2)}px, 0)`;
      if (Math.abs(target[0] - cur[0]) + Math.abs(target[1] - cur[1]) > 0.05) raf = requestAnimationFrame(tick);
    };
    const onOrient = (e: DeviceOrientationEvent) => {
      if (e.beta === null || e.gamma === null) return;
      if (!base) base = [e.gamma, e.beta];
      const clamp = (v: number) => Math.max(-1, Math.min(1, v / 30));
      target = [-14 * clamp(e.gamma - base[0]), -10 * clamp(e.beta - base[1])];
      if (!raf) raf = requestAnimationFrame(tick);
    };
    window.addEventListener("deviceorientation", onOrient, { passive: true });
    return () => {
      window.removeEventListener("deviceorientation", onOrient);
      cancelAnimationFrame(raf);
    };
  }, [still]);

  const allowTilt = async () => {
    const DOE = window.DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> };
    try {
      await DOE.requestPermission?.();
    } catch {
      /* declined or unavailable: touch still works */
    }
    setAskTilt(false);
  };

  useEffect(() => {
    if (!window.matchMedia(LIVE_QUERY).matches) {
      // a client-only capability check, so it has to run after hydration
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setStill(true);
      return;
    }
    let stop: (() => void) | undefined;
    let cancelled = false;
    import("./prism/engine")
      .then(({ startPrism }) =>
        startPrism({ stage: stage.current!, gl: gl.current!, fx: fx.current!, copy: copyRef.current }),
      )
      .then((s) => {
        if (cancelled) s();
        else stop = s;
      })
      .catch(() => {
        /* the page still works without the animation */
      });
    return () => {
      cancelled = true;
      stop?.();
    };
  }, []);

  useEffect(() => {
    if (!menu) return;
    const close = (e: KeyboardEvent) => e.key === "Escape" && setMenu(false);
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [menu]);

  const pick = (i: number) => {
    if (i === active) return;
    setActive(i);
    setSwap(true);
    window.setTimeout(() => {
      setShown(i);
      setSwap(false);
    }, 160);
  };

  const tab = tabs[shown];
  const act = async () => {
    if (tab.copy) {
      try {
        await navigator.clipboard.writeText(tab.text);
      } catch {
        /* clipboard blocked: nothing else to do */
      }
      setDone(true);
      window.setTimeout(() => setDone(false), 1400);
    } else if (tab.preset) {
      window.dispatchEvent(new CustomEvent("cf:preset", { detail: tab.preset }));
      document.getElementById("explore")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <section className={`hero${still ? " is-still" : ""}`} aria-label="Cancer Fingerprints">
      <div className="stage" ref={stage} aria-hidden="true">
        <canvas id="gl" ref={gl} />
        <canvas id="fx" ref={fx} />
        <div className="still" ref={stillRef}>
          {/* rendered from the live scene (illustrative, not data); desktops get a 1-pixel stand-in */}
          <picture>
            <source media={LIVE_QUERY} srcSet={BLANK} />
            <img src="/prism-still.webp" alt="" width={1400} height={940} decoding="async" />
          </picture>
          <div className="sheen" />
        </div>
      </div>

      <header className="nav">
        <div className="brand">
          <a href="#" aria-label="Cancer Fingerprints, top of page" className="brand-mark">
            <Logo size={24} mono />
          </a>
          <span className="brand-slash">/</span>
          <a href="#" className="brand-name">
            fingerprints
          </a>
          <nav className="links" aria-label="Sections">
            {NAV.map((n) => (
              <a key={n.href} href={n.href}>
                {n.label}
              </a>
            ))}
          </nav>
        </div>
        <div className="right">
          <a className="ask" href="#explore">
            Explore tumours
          </a>
          <a className="icon-btn" href={repo} aria-label="Source code on GitHub">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.1.79-.25.79-.56v-2c-3.2.7-3.87-1.37-3.87-1.37-.52-1.33-1.28-1.68-1.28-1.68-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.03 1.76 2.69 1.25 3.35.96.1-.74.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.68 0-1.25.45-2.28 1.18-3.08-.12-.29-.51-1.46.11-3.04 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.62 1.58.23 2.75.11 3.04.74.8 1.18 1.83 1.18 3.08 0 4.41-2.69 5.38-5.25 5.67.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
            </svg>
          </a>
          <button
            className="icon-btn menu"
            aria-label={menu ? "Close menu" : "Open menu"}
            aria-expanded={menu}
            aria-controls="hero-menu"
            onClick={() => setMenu((v) => !v)}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
              <path d={menu ? "M6 6l12 12M18 6 6 18" : "M4 8h16M4 16h16"} />
            </svg>
          </button>
        </div>
        {menu && (
          <nav id="hero-menu" className="menu-panel" aria-label="Sections">
            {NAV.map((n) => (
              <a key={n.href} href={n.href} onClick={() => setMenu(false)}>
                {n.label}
              </a>
            ))}
            <a href={repo}>Source code</a>
          </nav>
        )}
      </header>

      <div className="copy" ref={copyRef}>
        <h1 className="wordmark rise">
          <span>Cancer</span>
          <span>Fingerprints</span>
        </h1>
        <p className="lede rise">
          <span>One tumour&apos;s mutations,</span>
          <span>split into their likely causes.</span>
        </p>
        <div className="tabs rise" role="tablist" aria-label="Examples">
          {tabs.map((t, i) => (
            <span key={t.label} className="tab-wrap">
              {i > 0 && (
                <span className="dot" aria-hidden="true">
                  ·
                </span>
              )}
              <button className="tab" role="tab" aria-selected={i === active} onClick={() => pick(i)}>
                {t.label}
              </button>
            </span>
          ))}
        </div>
        <div className="cmd rise">
          <span className={`cmd-text${swap ? " swap" : ""}`} aria-live="polite">
            {tab.text}
          </span>
          <button
            className={`copy-btn${done ? " done" : ""}`}
            onClick={act}
            aria-label={tab.copy ? "Copy command" : `Explore ${tab.label.toLowerCase()} tumours`}
          >
            {tab.copy ? (
              <>
                <svg className="cp" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                  <rect x="8" y="8" width="12" height="12" rx="2.5" />
                  <path d="M16 8V6.5A2.5 2.5 0 0 0 13.5 4h-7A2.5 2.5 0 0 0 4 6.5v7A2.5 2.5 0 0 0 6.5 16H8" />
                </svg>
                <svg className="ok" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="m5 12.5 4.5 4.5L19 7.5" />
                </svg>
              </>
            ) : (
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 5v14M6 13l6 6 6-6" />
              </svg>
            )}
          </button>
        </div>
        <p className="note rise">Education and research only. Not a medical test.</p>
        {askTilt && (
          <button className="tilt-btn" onClick={allowTilt}>
            Tilt your phone to move the prism
          </button>
        )}
        <p className="key rise">
          <span className="key-swatches" aria-hidden="true">
            {SUB_ORDER.map((c) => (
              <span key={c} className="key-chip">
                <i style={{ background: SUB_COLOURS[c] }} />
                {c}
              </span>
            ))}
          </span>
          <span className="key-text">
            The light is a picture of the idea, not data: the six kinds of DNA letter change, coloured as in the
            charts below.
          </span>
        </p>
      </div>
    </section>
  );
}
