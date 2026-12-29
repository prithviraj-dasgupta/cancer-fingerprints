"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { causeOf, verdict } from "@/lib/causes";
import { STATUS_LABEL } from "@/lib/palette";
import { examplesOf, poolOf, PRESETS } from "@/lib/presets";
import { inPlotOrder } from "@/lib/references";
import { pct, summarise } from "@/lib/summary";
import type { Gallery, Tumour } from "@/lib/types";
import { Pattern } from "./Pattern";
import { Print } from "./Print";

/** Why this tumour is on screen: a clear example, a random pick, or a shared link. */
type Source = "example" | "random" | "shared" | "missing";

const pickRandom = <T,>(xs: T[]): T => xs[Math.floor(Math.random() * xs.length)];
const presetOf = (key: string) => PRESETS.find((p) => p.key === key) ?? PRESETS[0];

export default function Tumours() {
  const [g, setG] = useState<Gallery | null>(null);
  const [failed, setFailed] = useState(false);
  const [preset, setPreset] = useState(PRESETS[0].key);
  const [id, setId] = useState<string | null>(null);
  const [source, setSource] = useState<Source>("example");
  const settled = useRef(false);
  const root = useRef<HTMLDivElement>(null);

  // Next keeps this page mounted but hidden while the visitor is on another page and runs effects again
  // when they return. Load once, so the tumour they were looking at is still there.
  useEffect(() => {
    if (settled.current) return;
    let live = true;
    fetch("/gallery.json")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((d: Gallery) => {
        if (!live) return;
        // a shared link (?t=TCGA-XX-XXXX) opens that tumour, otherwise start on a clear smoker
        const wanted = new URLSearchParams(window.location.search).get("t");
        const shared = wanted ? d.tumours.find((x) => x.id === wanted) : undefined;
        const kind = shared && PRESETS.find((p) => p.pick(shared, d));
        if (shared && kind) {
          setPreset(kind.key);
          setId(shared.id);
          setSource("shared");
        } else {
          setId(pickRandom(examplesOf(PRESETS[0], d)).id);
          if (wanted) setSource("missing");
        }
        settled.current = true;
        setG(d);
        if (wanted && !window.location.hash && window.scrollY < 80)
          requestAnimationFrame(() => root.current?.closest("section")?.scrollIntoView());
      })
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
    };
  }, []);

  /** Show a tumour the visitor asked for, and keep the address in step so refresh and share both work. */
  const open = (t: Tumour, why: Source) => {
    setId(t.id);
    setSource(why);
    window.history.replaceState(null, "", `/?t=${t.id}`);
  };
  const choose = (key: string) => {
    if (!g) return;
    setPreset(key);
    open(pickRandom(examplesOf(presetOf(key), g)), "example");
  };
  const another = () => {
    if (!g) return;
    const pool = poolOf(presetOf(preset), g).filter((t) => t.id !== id);
    if (pool.length) open(pickRandom(pool), "random");
  };

  const t = g?.tumours.find((x) => x.id === id);
  return (
    <div ref={root}>
      <div className="kinds" role="group" aria-label="Kind of tumour">
        {PRESETS.map((p) => (
          <button key={p.key} aria-pressed={p.key === preset} disabled={!g} onClick={() => choose(p.key)}>
            {p.title}
          </button>
        ))}
      </div>
      {failed && <p role="alert">The tumours didn&rsquo;t load. Check your connection and refresh the page.</p>}
      {!failed && !(g && t) && <p className="tumour-wait">Loading the tumours…</p>}
      {g && t && <Result t={t} g={g} source={source} pool={poolOf(presetOf(preset), g).length} onAnother={another} />}
    </div>
  );
}

function Result({
  t,
  g,
  source,
  pool,
  onAnother,
}: {
  t: Tumour;
  g: Gallery;
  source: Source;
  pool: number;
  onAnother: () => void;
}) {
  const s = useMemo(() => summarise(t.f, t.n, t.cos, g), [t, g]);
  const pattern = useMemo(() => inPlotOrder(g, t), [t, g]);
  const shown = useMemo(() => s.groups.filter(([, v]) => v >= 0.005), [s]);
  const [focus, setFocus] = useState<{ id: string; key: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [manual, setManual] = useState<string | null>(null); // clipboard blocked: show the link instead
  // a new tumour starts with nothing singled out
  const key = focus?.id === t.id && shown.some(([k]) => k === focus.key) ? focus.key : null;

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
    <div className="tumour">
      <div className="tumour-print card">
        <p className="card-top">
          <b>{t.id}</b>
          <span>{t.n.toLocaleString("en-GB")} changes</span>
        </p>
        <Print
          groups={s.groups}
          focus={key}
          label={`This tumour’s fingerprint: ${shown.map(([k, v]) => `${pct(v)} ${causeOf(k).inline}`).join(", ")}`}
        />
      </div>
      <div className="tumour-words">
        <h3 aria-live="polite">
          <span key={t.id} className="swap">
            {verdict(s.groups)}
          </span>
        </h3>
        {s.lowConfidence && (
          <p className="warn" role="note">
            <strong>This one is hard to read.</strong> The causes we check only partly explain it, so don&rsquo;t rely on
            these numbers.
          </p>
        )}
        <ul className="shares">
          {shown.map(([k, v]) => (
            <li key={k}>
              <button aria-expanded={key === k} onClick={() => setFocus(key === k ? null : { id: t.id, key: k })}>
                <i style={{ background: causeOf(k).colour }} />
                <span>{causeOf(k).name}</span>
                <b>{v < 0.01 ? "under 1%" : pct(v)}</b>
              </button>
              <div className="fold" data-open={key === k ? "" : undefined} inert={key !== k}>
                <p>{causeOf(k).says}</p>
              </div>
            </li>
          ))}
        </ul>
        <p className="quiet">
          Tap a cause to see what it means and where it is in the print.{" "}
          {source === "example" &&
            `We picked this tumour because it’s a clear example. There are ${pool} of this kind.`}
          {source === "random" && `Picked at random from ${pool} of this kind.`}
          {source === "shared" && "This is the tumour from your link."}
          {source === "missing" && "The tumour in your link isn’t in this collection, so here is a clear example."}
        </p>
        <div className="row">
          <button className="button" onClick={onAnother}>
            Show another
          </button>
          <button className="button plain" onClick={share}>
            {copied ? "Link copied" : "Copy link"}
          </button>
        </div>
        {manual && (
          <label className="manual">
            Copy this link:
            <input readOnly autoFocus value={manual} onFocus={(e) => e.currentTarget.select()} />
          </label>
        )}
        <details className="nerd">
          <summary>The scientific details</summary>
          <Pattern bars={pattern} label="This tumour’s 96-channel mutation profile" />
          <p>
            {g.cohorts[t.c].label}, TCGA case {t.id}, {t.type.toLowerCase()}. {t.n.toLocaleString("en-GB")} mutations
            used. Fit (cosine similarity) {t.cos.toFixed(2)}; anything under 0.90 gets the warning above.
          </p>
          <table>
            <thead>
              <tr>
                <th>COSMIC signature</th>
                <th>Share</th>
                <th>Linked to</th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(t.f)
                .sort((a, b) => b[1] - a[1])
                .map(([name, v]) => (
                  <tr key={name}>
                    <td>
                      <a href={g.signatures[name].page}>{name}</a>
                    </td>
                    <td>{pct(v)}</td>
                    <td>
                      {g.signatures[name].plain} ({STATUS_LABEL[g.signatures[name].status]})
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </details>
      </div>
    </div>
  );
}
