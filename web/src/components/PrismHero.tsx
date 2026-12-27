"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { SiteNav } from "./SiteNav";

/** Where the live 3D prism runs: a precise pointer and a wide screen. Everything else gets the still. */
const LIVE_QUERY = "(pointer: fine) and (min-width: 820px)";
const BLANK = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";

export default function PrismHero() {
  const stage = useRef<HTMLDivElement>(null);
  const gl = useRef<HTMLCanvasElement>(null);
  const fx = useRef<HTMLCanvasElement>(null);
  const copyRef = useRef<HTMLDivElement>(null);
  const stillRef = useRef<HTMLDivElement>(null);
  // Phones and tablets get a pre-rendered still instead of the live 3D scene (see LIVE_QUERY)
  const [still, setStill] = useState(false);
  const router = useRouter();
  // the method and limits sections moved to /how; old shared links to them land there
  useEffect(() => {
    const h = window.location.hash;
    if (h === "#how" || h === "#limits") router.replace(`/how${h}`);
  }, [router]);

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

  // Live 3D or still, kept in step with the window: resizing across the breakpoint swaps one for the other
  useEffect(() => {
    const live = window.matchMedia(LIVE_QUERY);
    let stop: (() => void) | undefined;
    let run = 0;
    const sync = () => {
      const mine = ++run;
      stop?.();
      stop = undefined;
      setStill(!live.matches);
      if (!live.matches) return;
      import("./prism/engine")
        .then(({ startPrism }) =>
          startPrism({ stage: stage.current!, gl: gl.current!, fx: fx.current!, copy: copyRef.current }),
        )
        .then((s) => {
          if (mine === run) stop = s;
          else s();
        })
        .catch(() => {
          /* the page still works without the animation */
        });
    };
    sync();
    live.addEventListener("change", sync);
    return () => {
      run++;
      live.removeEventListener("change", sync);
      stop?.();
    };
  }, []);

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

      <SiteNav />
      <div className="copy" ref={copyRef}>
        <h1 className="wordmark rise">
          <span>Cancer</span>
          <span>Fingerprints</span>
        </h1>
        <p className="lede rise">
          <span>One tumour&apos;s mutations,</span>
          <span>split into their likely causes.</span>
        </p>
        <div className="cta-row rise">
          <a className="cta" href="#explore">
            Explore real tumours
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 5v14M6 13l6 6 6-6" />
            </svg>
          </a>
          {askTilt && (
            <button className="tilt-btn" onClick={allowTilt} aria-label="Tilt your phone to move the prism">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="7" y="3" width="10" height="18" rx="2.5" transform="rotate(-14 12 12)" />
                <path d="M3.5 9.5a9 9 0 0 0 1 6M20.5 14.5a9 9 0 0 0-1-6" />
              </svg>
            </button>
          )}
        </div>
        <p className="note rise">Education and research only. Not a medical test.</p>
      </div>
    </section>
  );
}
