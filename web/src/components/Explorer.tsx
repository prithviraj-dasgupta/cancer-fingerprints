"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { GROUP_COLOURS, STATUS_LABEL } from "@/lib/palette";
import { LAYMAN, pct, percentileBelow, summarise } from "@/lib/summary";
import type { Gallery, Tumour } from "@/lib/types";
import { Odometer, useRunOnView } from "./Motion";
import { Spectrum } from "./Spectrum";
import { Term } from "./Term";
import { useCollapsible } from "@astryxdesign/core/Collapsible";

interface Preset {
  key: string;
  title: string;
  blurb: string;
  pick: (t: Tumour, g: Gallery) => boolean;
}

const PRESETS: Preset[] = [
  {
    key: "lung-smoker",
    title: "Lung cancer, a smoker",
    blurb: "Lung tumours from people recorded as current smokers or recent ex-smokers.",
    pick: (t, g) => g.cohorts[t.c].type === "lung" && t.tag === "smoker",
  },
  {
    key: "lung-never",
    title: "Lung cancer, never smoked",
    blurb: "Lung tumours from lifelong non-smokers. Often a very different picture.",
    pick: (t, g) => g.cohorts[t.c].type === "lung" && t.tag === "never",
  },
  {
    key: "skin",
    title: "Skin melanoma",
    blurb: "The cancer most clearly linked to sunlight.",
    pick: (t, g) => g.cohorts[t.c].type === "melanoma",
  },
  {
    key: "bowel-msi",
    title: "Bowel cancer, repair defect",
    blurb: "Colon and rectal tumours flagged MSI, a sign the DNA spell-checker is broken.",
    pick: (t) => t.tag === "MSI",
  },
  {
    key: "bowel-mss",
    title: "Bowel cancer, repair intact",
    blurb: "Colon and rectal tumours flagged MSS, the common stable kind.",
    pick: (t) => t.tag === "MSS",
  },
];

const pickRandom = <T,>(xs: T[]): T => xs[Math.floor(Math.random() * xs.length)];

export default function Explorer() {
  const [data, setData] = useState<Gallery | null>(null);
  const [error, setError] = useState(false);
  const [preset, setPreset] = useState(PRESETS[0].key);
  const [id, setId] = useState<string | null>(null);

  // Next keeps this page mounted but hidden while the visitor is on /how, and runs effects again when they
  // come back. Load once, so the tumour they were looking at is still there.
  const settled = useRef(false);
  useEffect(() => {
    if (settled.current) return;
    let live = true;
    fetch("/gallery.json")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((d: Gallery) => {
        if (!live) return;
        // A shared link (?t=TCGA-XX-XXXX) opens that tumour; otherwise start on a random smoker.
        const wanted = new URLSearchParams(window.location.search).get("t");
        const shared = wanted ? d.tumours.find((x) => x.id === wanted) : undefined;
        const p = shared ? PRESETS.find((x) => x.pick(shared, d)) : undefined;
        if (shared && p) {
          setPreset(p.key);
          setId(shared.id);
        } else {
          // Open on a clear, well-fitted example so the first impression is typical, not an outlier.
          const clear = d.tumours.filter(
            (x) => PRESETS[0].pick(x, d) && x.cos >= 0.93 && (x.f.SBS4 ?? 0) >= 0.4,
          );
          setId(pickRandom(clear).id);
        }
        settled.current = true;
        setData(d);
      })
      .catch(() => live && setError(true));
    return () => {
      live = false;
    };
  }, []);

  // arriving from /how at /#findings: the browser scrolled before the gallery filled in above it, so go again
  const loaded = data !== null;
  const scrolled = useRef(false);
  useEffect(() => {
    if (!loaded || scrolled.current) return;
    scrolled.current = true;
    const target = window.location.hash.slice(1);
    if (target && target !== "explore") document.getElementById(target)?.scrollIntoView();
  }, [loaded]);

  const pool = useMemo(() => {
    if (!data) return [];
    const p = PRESETS.find((x) => x.key === preset) ?? PRESETS[0];
    return data.tumours.filter((t) => p.pick(t, data));
  }, [data, preset]);

  const choose = useCallback(
    (key: string) => {
      if (!data) return;
      const p = PRESETS.find((x) => x.key === key) ?? PRESETS[0];
      const list = data.tumours.filter((t) => p.pick(t, data));
      setPreset(key);
      setId(pickRandom(list).id);
    },
    [data],
  );

  const another = () => {
    if (!pool.length) return;
    let next = pickRandom(pool);
    if (pool.length > 1) while (next.id === id) next = pickRandom(pool);
    setId(next.id);
  };

  if (error)
    return (
      <p role="alert" className="rounded-xl border border-line bg-surface p-6 text-muted">
        The tumour gallery could not be loaded. Please refresh the page.
      </p>
    );
  if (!data || !id)
    return <p className="rounded-xl border border-line bg-surface p-6 text-muted">Loading the tumour gallery…</p>;

  const tumour = data.tumours.find((t) => t.id === id) ?? pool[0];
  const current = PRESETS.find((p) => p.key === preset) ?? PRESETS[0];
  return (
    <div>
      <Tabs value={preset} onChange={choose} />
      <p key={current.key} className="swap mt-4 text-sm text-muted">
        {current.blurb}
      </p>
      <Result t={tumour} g={data} onAnother={another} poolSize={pool.length} />
    </div>
  );
}

const TAB =
  "tab press flex h-11 shrink-0 items-center rounded-full border px-4 text-sm font-semibold whitespace-nowrap";

/**
 * The tumour-kind tabs. One row that scrolls sideways on a phone. A white copy of the row sits on
 * top, clipped to the active tab; changing tab slides the clip, so the highlight glides across.
 */
function Tabs({ value, onChange }: { value: string; onChange: (key: string) => void }) {
  const row = useRef<HTMLDivElement>(null);
  const [clip, setClip] = useState<string | null>(null);

  useLayoutEffect(() => {
    const el = row.current;
    if (!el) return;
    const measure = () => {
      const btn = el.querySelector<HTMLElement>(`[data-key="${value}"]`);
      if (!btn) return;
      const l = btn.offsetLeft;
      const r = el.offsetWidth - l - btn.offsetWidth;
      setClip(`inset(0 ${r}px 0 ${l}px round 999px)`);
      // keep the active tab in view on a narrow screen without moving the page up or down
      const sc = el.parentElement;
      if (sc && (l < sc.scrollLeft || l + btn.offsetWidth > sc.scrollLeft + sc.clientWidth))
        sc.scrollTo({ left: l - 20, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [value]);

  // the first measurement snaps into place; only later changes glide
  useEffect(() => {
    if (!clip || row.current?.dataset.anim !== undefined) return;
    const id = requestAnimationFrame(() => row.current && (row.current.dataset.anim = ""));
    return () => cancelAnimationFrame(id);
  }, [clip]);

  return (
    <div className="tabs-scroll -mx-5 overflow-x-auto px-5" style={{ "--gutter-x": "20px" } as React.CSSProperties}>
      <div
        ref={row}
        role="tablist"
        aria-label="Kind of tumour"
        data-ready={clip ? "" : undefined}
        className="relative flex w-max gap-2 py-0.5"
      >
        {PRESETS.map((p) => (
          <button
            key={p.key}
            data-key={p.key}
            role="tab"
            aria-selected={p.key === value}
            onClick={() => onChange(p.key)}
            className={`${TAB} ${
              p.key === value
                ? "border-ink bg-ink text-paper"
                : "border-line bg-chip text-muted hover:border-white/25 hover:text-ink"
            }`}
          >
            {p.title}
          </button>
        ))}
        <div
          aria-hidden="true"
          className="tab-overlay pointer-events-none absolute inset-0 flex gap-2 py-0.5"
          style={clip ? { clipPath: clip } : undefined}
        >
          {PRESETS.map((p) => (
            <span key={p.key} className={`${TAB} border-ink bg-ink text-paper`}>
              {p.title}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

function Result({
  t,
  g,
  onAnother,
  poolSize,
}: {
  t: Tumour;
  g: Gallery;
  onAnother: () => void;
  poolSize: number;
}) {
  const cohort = g.cohorts[t.c];
  const s = useMemo(() => summarise(t.f, t.n, t.cos, g), [t, g]);
  const [copied, setCopied] = useState(false);
  const [manual, setManual] = useState<string | null>(null); // clipboard blocked: show the link to copy by hand
  const bars = useRef<HTMLUListElement>(null);
  useRunOnView(bars);
  const spec = useRef<HTMLDivElement>(null);
  useRunOnView(spec);
  const top = s.groups[0];
  const peers = useMemo(() => {
    const topGroup = top[0];
    return g.tumours
      .filter((x) => g.cohorts[x.c].project === cohort.project)
      .map((x) => summarise(x.f, x.n, x.cos, g).groups.find(([k]) => k === topGroup)?.[1] ?? 0);
  }, [g, cohort.project, top]);
  const below = percentileBelow(peers, top[1]);

  const sigs = Object.entries(t.f).sort((a, b) => b[1] - a[1]);
  const share = async () => {
    const url = `${window.location.origin}/?t=${t.id}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setManual(url);
    }
  };

  return (
    <article className="mt-6 overflow-hidden rounded-2xl border border-line bg-surface">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3 text-sm md:px-8">
        <p key={t.id} className="swap text-muted">
          <span className="font-semibold text-ink">{cohort.label}</span> ·{" "}
          <span className="whitespace-nowrap">TCGA case {t.id}</span> · {t.type.toLowerCase()} ·{" "}
          <span className="whitespace-nowrap tabular-nums">{t.n} mutations read</span>
        </p>
        <div className="flex gap-2">
          <button
            onClick={share}
            className="press h-10 rounded-lg border border-line px-3.5 font-semibold hover:border-white/25 hover:bg-white/5 pointer-coarse:h-11"
          >
            {copied ? "Link copied" : "Copy link"}
          </button>
          <button
            onClick={onAnother}
            disabled={poolSize < 2}
            className="press h-10 rounded-lg bg-ink px-3.5 font-semibold text-paper hover:bg-white disabled:opacity-40 pointer-coarse:h-11"
          >
            Show another tumour
          </button>
        </div>
        {manual && (
          <label className="swap flex w-full flex-col gap-1.5 text-muted">
            Copy this link:
            <input
              readOnly
              autoFocus
              value={manual}
              onFocus={(e) => e.currentTarget.select()}
              className="h-11 w-full rounded-lg border border-line bg-paper px-3 font-mono text-base text-ink"
            />
          </label>
        )}
      </div>

      <div className="grid gap-10 p-5 md:grid-cols-[1.05fr_1fr] md:gap-14 md:p-8">
        <div>
          <p className="text-sm font-medium text-dim">What the mutations point to</p>
          <div key={`h-${t.id}`} className="swap mt-3">
            <h3 className="font-serif text-[1.6rem] leading-[1.15] font-normal tracking-[-0.015em] text-balance md:text-[1.9rem]">
              {s.headline}
            </h3>
          </div>
          <p className="mt-4 leading-relaxed text-muted">
            These are shares of this tumour&apos;s mutations that best match each known pattern. They
            describe the DNA, not the person, and they are not a risk score.
          </p>

          <ul ref={bars} className="mt-7 space-y-4" aria-label="Share of mutations by likely cause">
            {s.groups.map(([k, v]) => (
              <li key={k}>
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="font-semibold">{g.groups[k]?.label ?? k}</span>
                  <span className="tabular-nums text-muted">
                    <Odometer value={pct(v)} />
                  </span>
                </div>
                <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-haem-soft">
                  <div
                    className="bar-fill h-full w-full rounded-full"
                    style={{
                      transform: `scaleX(${Math.max(v, 0.015)})`,
                      background: GROUP_COLOURS[k] ?? "#9d9bb8",
                    }}
                  />
                </div>
              </li>
            ))}
          </ul>

          <div key={`n-${t.id}`} className="swap">
            {s.lowConfidence && (
              <p role="note" className="mt-6 rounded-lg bg-amber-soft px-4 py-3 text-sm text-amber">
                <strong>Take this one with extra care.</strong> The known patterns we tested only partly rebuild
                this tumour&apos;s mutations (<Term def="fit">fit</Term> {t.cos.toFixed(2)}; we flag anything under 0.90). Something
                outside our shortlist may be at work.
              </p>
            )}
            {s.unknownFraction >= 0.05 && (
              <p className="mt-5 text-sm leading-relaxed text-muted">
                About {pct(s.unknownFraction)} of the mutations match patterns whose cause scientists do not know.
                That share is reported as unknown, not as a confident explanation.
              </p>
            )}
            <p className="mt-4 text-sm leading-relaxed text-muted">
              For context: its largest share ({pct(top[1])}) is higher than in {pct(below)} of the {peers.length}{" "}
              {cohort.label.toLowerCase()} tumours in this gallery.
            </p>
          </div>
        </div>

        <Fold label="What each cause means">
          <ul key={t.id} className="swap divide-y divide-line border-y border-line">
            {s.groups
              .filter(([, v]) => v >= 0.05)
              .map(([k]) => (
                <li key={k} className="py-4 text-sm">
                  <p className="flex items-center gap-2 font-semibold">
                    <span
                      aria-hidden="true"
                      className="size-2 shrink-0 rounded-full"
                      style={{ background: GROUP_COLOURS[k] ?? "#9d9bb8" }}
                    />
                    {g.groups[k]?.label ?? k}
                  </p>
                  <p className="mt-1.5 leading-relaxed text-muted">{LAYMAN[k]}</p>
                </li>
              ))}
          </ul>
        </Fold>
      </div>

      <div className="border-t border-line bg-black/20 p-5 md:p-8">
        <Fold label="The fingerprint itself">
          <p className="max-w-3xl leading-relaxed text-muted">
            Every mutation in this tumour is one DNA letter swapped for another. Sorting them by the swap and the
            neighbouring letters draws a pattern. Different causes draw different patterns.
          </p>
          <div ref={spec} className="mt-5 rounded-xl border border-line bg-surface p-4">
            <Spectrum channels={g.channels} counts={t.s} />
          </div>
        </Fold>

        <details className="group mt-6 rounded-xl border border-line bg-surface">
          <summary className="press flex min-h-12 cursor-pointer items-center gap-3 px-4 py-3 font-semibold hover:bg-white/[0.03]">
            <svg aria-hidden="true" viewBox="0 0 16 16" className="chev size-4 shrink-0 text-muted">
              <path d="M6 3.5 10.5 8 6 12.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            The individual signatures behind these shares
          </summary>
          <div className="overflow-x-auto px-4 pb-4">
            <table className="w-full min-w-[520px] text-left text-sm">
              <thead className="text-muted">
                <tr>
                  <th className="py-2 pr-3 font-semibold">Signature</th>
                  <th className="py-2 pr-3 font-semibold">Share</th>
                  <th className="py-2 pr-3 font-semibold">Plain English</th>
                  <th className="py-2 font-semibold">How sure are we</th>
                </tr>
              </thead>
              <tbody key={t.id} className="swap divide-y divide-line">
                {sigs.map(([name, v]) => {
                  const info = g.signatures[name];
                  return (
                    <tr key={name}>
                      <td className="py-2.5 pr-3 font-semibold whitespace-nowrap">
                        <a className="text-haem underline underline-offset-2" href={info.page} rel="noreferrer">
                          {name}
                        </a>
                      </td>
                      <td className="py-2.5 pr-3 tabular-nums">{pct(v)}</td>
                      <td className="py-2.5 pr-3">{info.plain}</td>
                      <td className="py-2.5 whitespace-nowrap text-muted">{STATUS_LABEL[info.status]}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </details>
      </div>
    </article>
  );
}

/**
 * A section of the result card. On a phone its body is behind a tap-to-open row, so the card leads with
 * the headline and bars; from the md breakpoint up it is always open and the row is a plain label.
 */
function Fold({ label, children }: { label: string; children: ReactNode }) {
  // Astryx's collapsible state machine: it supplies aria-expanded, aria-controls and the region id
  const { isOpen, triggerProps, regionProps } = useCollapsible({ isCollapsible: { defaultIsOpen: false } });
  return (
    <div>
      <p className="hidden text-sm font-medium text-dim md:block">{label}</p>
      <button
        type="button"
        {...triggerProps}
        className="press -mx-2 flex min-h-12 w-[calc(100%+1rem)] items-center justify-between gap-3 rounded-lg px-2 text-left font-semibold md:hidden"
      >
        {label}
        <svg
          aria-hidden="true"
          viewBox="0 0 16 16"
          className={`size-4 shrink-0 text-muted transition-transform duration-200 ${isOpen ? "rotate-90" : ""}`}
        >
          <path d="M6 3.5 10.5 8 6 12.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      <div {...regionProps} className={`${isOpen ? "swap block" : "hidden"} pt-2 md:block md:pt-3`}>
        {children}
      </div>
    </div>
  );
}
