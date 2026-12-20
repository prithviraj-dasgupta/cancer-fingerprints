"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GROUP_COLOURS, STATUS_LABEL } from "@/lib/palette";
import { LAYMAN, pct, percentileBelow, summarise } from "@/lib/summary";
import type { Gallery, Tumour } from "@/lib/types";
import { Odometer, useRunOnView } from "./Motion";
import { Spectrum } from "./Spectrum";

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

  useEffect(() => {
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
        setData(d);
      })
      .catch(() => live && setError(true));
    return () => {
      live = false;
    };
  }, []);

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

  // the hero's example arrows ask for a preset; remember it if the gallery is still loading
  const pending = useRef<string | null>(null);
  useEffect(() => {
    const onPreset = (e: Event) => {
      const key = (e as CustomEvent<string>).detail;
      if (!PRESETS.some((p) => p.key === key)) return;
      if (data) choose(key);
      else pending.current = key;
    };
    window.addEventListener("cf:preset", onPreset);
    return () => window.removeEventListener("cf:preset", onPreset);
  }, [data, choose]);
  useEffect(() => {
    if (data && pending.current) {
      const key = pending.current;
      pending.current = null;
      choose(key);
    }
  }, [data, choose]);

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
      <div role="tablist" aria-label="Kind of tumour" className="flex flex-wrap gap-2">
        {PRESETS.map((p) => (
          <button
            key={p.key}
            role="tab"
            aria-selected={p.key === preset}
            onClick={() => choose(p.key)}
            className={`rounded-full border px-4 py-2 text-sm font-semibold transition-colors ${
              p.key === preset
                ? "border-ink bg-ink text-paper"
                : "border-line bg-chip text-muted hover:border-white/25 hover:text-ink"
            }`}
          >
            {p.title}
          </button>
        ))}
      </div>
      <p className="mt-3 text-sm text-muted">{current.blurb}</p>
      <Result key={tumour.id} t={tumour} g={data} onAnother={another} poolSize={pool.length} />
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
  const bars = useRef<HTMLUListElement>(null);
  useRunOnView(bars);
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
      window.prompt("Copy this link", url);
    }
  };

  return (
    <article className="mt-6 overflow-hidden rounded-2xl border border-line bg-surface">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3 text-sm">
        <p className="text-muted">
          <span className="font-semibold text-ink">{cohort.label}</span> · TCGA case {t.id} ·{" "}
          {t.type.toLowerCase()} · {t.n} mutations read
        </p>
        <div className="flex gap-2">
          <button
            onClick={share}
            className="rounded-lg border border-line px-3 py-1.5 font-semibold hover:border-white/25"
          >
            {copied ? "Link copied" : "Copy link"}
          </button>
          <button
            onClick={onAnother}
            disabled={poolSize < 2}
            className="rounded-lg bg-ink px-3 py-1.5 font-semibold text-paper hover:opacity-90 disabled:opacity-40"
          >
            Show another tumour
          </button>
        </div>
      </div>

      <div className="grid gap-10 p-5 md:grid-cols-[1.05fr_1fr] md:p-8">
        <div>
          <p className="text-sm font-semibold tracking-wide text-dim uppercase">What the mutations point to</p>
          <h3 className="mt-2 text-2xl leading-snug font-bold tracking-tight">{s.headline}</h3>
          <p className="mt-3 text-muted">
            These are shares of this tumour&apos;s mutations that best match each known pattern. They
            describe the DNA, not the person, and they are not a risk score.
          </p>

          <ul ref={bars} className="mt-6 space-y-3" aria-label="Share of mutations by likely cause">
            {s.groups.map(([k, v]) => (
              <li key={k}>
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="font-semibold">{g.groups[k]?.label ?? k}</span>
                  <span className="tabular-nums text-muted">
                    <Odometer value={pct(v)} />
                  </span>
                </div>
                <div className="mt-1 h-3 overflow-hidden rounded-full bg-haem-soft">
                  <div
                    className="bar-fill h-full rounded-full"
                    style={{ width: `${Math.max(v * 100, 1.5)}%`, background: GROUP_COLOURS[k] ?? "#9d9bb8" }}
                  />
                </div>
              </li>
            ))}
          </ul>

          {s.lowConfidence && (
            <p role="note" className="mt-6 rounded-lg bg-amber-soft px-4 py-3 text-sm text-amber">
              <strong>Take this one with extra care.</strong> The known patterns we tested only partly rebuild
              this tumour&apos;s mutations (fit {t.cos.toFixed(2)}; we flag anything under 0.90). Something outside
              our shortlist may be at work.
            </p>
          )}
          {s.unknownFraction >= 0.05 && (
            <p className="mt-4 text-sm text-muted">
              About {pct(s.unknownFraction)} of the mutations match patterns whose cause scientists do not know.
              That share is reported as unknown, not as a confident explanation.
            </p>
          )}
          <p className="mt-4 text-sm text-muted">
            For context: its largest share ({pct(top[1])}) is higher than in {pct(below)} of the {peers.length}{" "}
            {cohort.label.toLowerCase()} tumours in this gallery.
          </p>
        </div>

        <div>
          <p className="text-sm font-semibold tracking-wide text-dim uppercase">What each cause means</p>
          <ul className="mt-3 divide-y divide-line border-y border-line">
            {s.groups
              .filter(([, v]) => v >= 0.05)
              .map(([k]) => (
                <li key={k} className="py-3 text-sm">
                  <p className="font-semibold">{g.groups[k]?.label ?? k}</p>
                  <p className="mt-1 text-muted">{LAYMAN[k]}</p>
                </li>
              ))}
          </ul>
        </div>
      </div>

      <div className="border-t border-line bg-black/20 p-5 md:p-8">
        <p className="text-sm font-semibold tracking-wide text-dim uppercase">The fingerprint itself</p>
        <p className="mt-2 max-w-3xl text-muted">
          Every mutation in this tumour is one DNA letter swapped for another. Sorting them by the swap and the
          neighbouring letters draws a pattern. Different causes draw different patterns.
        </p>
        <div className="mt-5 overflow-x-auto rounded-xl border border-line bg-surface p-4">
          <div className="min-w-[640px]">
            <Spectrum channels={g.channels} counts={t.s} />
          </div>
        </div>

        <details className="mt-6 rounded-xl border border-line bg-surface p-4">
          <summary className="cursor-pointer font-semibold">The individual signatures behind these shares</summary>
          <table className="mt-4 w-full text-left text-sm">
            <thead className="text-muted">
              <tr>
                <th className="py-2 pr-3 font-semibold">Signature</th>
                <th className="py-2 pr-3 font-semibold">Share</th>
                <th className="py-2 pr-3 font-semibold">Plain English</th>
                <th className="py-2 font-semibold">How sure are we</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {sigs.map(([name, v]) => {
                const info = g.signatures[name];
                return (
                  <tr key={name}>
                    <td className="py-2 pr-3 font-semibold whitespace-nowrap">
                      <a className="text-haem underline underline-offset-2" href={info.page} rel="noreferrer">
                        {name}
                      </a>
                    </td>
                    <td className="py-2 pr-3 tabular-nums">{pct(v)}</td>
                    <td className="py-2 pr-3">{info.plain}</td>
                    <td className="py-2 whitespace-nowrap text-muted">{STATUS_LABEL[info.status]}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </details>
      </div>
    </article>
  );
}
