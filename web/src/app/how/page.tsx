import type { Metadata } from "next";
import Link from "next/link";
import { CopyCommand } from "@/components/CopyCommand";
import { RevealHeading, Stagger } from "@/components/Motion";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteNav } from "@/components/SiteNav";
import { Term } from "@/components/Term";
import { SUB_COLOURS, SUB_ORDER } from "@/lib/palette";
import { H2, LEAD, REPO, SECTION } from "@/lib/ui";

export const metadata: Metadata = {
  title: "How it works · Cancer Fingerprints",
  description:
    "How Cancer Fingerprints reads a tumour's mutation pattern, what it cannot tell you, and how to run it yourself. Education and research only.",
  alternates: { canonical: "/how" },
};

export default function How() {
  return (
    <>
      <div className="hero hero-bar">
        <SiteNav />
      </div>

      <main className="flex-1">
        <section className="mx-auto max-w-6xl px-5 pt-14 pb-4 md:pt-20">
          <Link
            href="/#explore"
            className="press -ml-2 inline-flex h-11 items-center gap-2 rounded-lg px-2 text-sm font-semibold text-muted hover:text-ink"
          >
            <span aria-hidden="true">←</span> Back to the tumours
          </Link>
          <h1 className="mt-6 max-w-3xl font-serif text-[clamp(2.4rem,5.4vw,4rem)] leading-[1.02] font-normal tracking-[-0.03em]">
            How it works
          </h1>
          <p className={LEAD}>
            The method step by step, what it can and cannot tell you, and how to run the full tool yourself.
          </p>
        </section>

        <section id="how" className="scroll-mt-4">
          <div className={`${SECTION} grid gap-12 md:grid-cols-[1fr_1.7fr] md:gap-16`}>
            <div>
              <RevealHeading className={H2}>How a fingerprint is read</RevealHeading>
              <p className={LEAD}>
                No black box and no trained AI model. The method is a standard, checkable piece of maths.
              </p>
            </div>
            <Stagger as="ol" className="grid gap-x-10 gap-y-10 sm:grid-cols-2">
              <Step n={1} title="Count the mutations">
                Each single-letter DNA change in a tumour is filed under 96 types: which letter changed, plus the
                letters on either side.
              </Step>
              <Step n={2} title="Compare with known patterns">
                Researchers have catalogued the patterns left by specific processes. This is the{" "}
                <Term def="cosmic">COSMIC</Term> reference set, v3.4.
              </Step>
              <Step n={3} title="Find the best mix">
                A standard method (non-negative least squares) finds the mix of known patterns that rebuilds the
                tumour&apos;s profile most closely.
              </Step>
              <Step n={4} title="Say it carefully">
                The mix is turned into plain English with hedged wording, and flagged when the fit is poor
                (cosine under 0.90).
              </Step>
            </Stagger>
          </div>
        </section>

        <section id="limits" className="scroll-mt-4 border-t border-line bg-surface">
          <div className={SECTION}>
            <RevealHeading className={H2}>What this can and cannot do</RevealHeading>
            <Stagger className="mt-12 grid gap-12 md:grid-cols-2 md:gap-16">
              <div>
                <h3 className="font-serif text-2xl font-normal tracking-[-0.01em]">Why you cannot upload your own tumour here</h3>
                <p className="mt-3 leading-relaxed text-muted">
                  The reference patterns come from COSMIC, whose terms do not allow its data to be put on a free,
                  public website. So this page shows precomputed results for real tumours from the public TCGA
                  project and contains no COSMIC data. The full tool, which does take an uploaded file, is open
                  source and runs on your own computer or in your own Codespace.
                </p>
                <a
                  className="press mt-6 inline-flex h-11 items-center gap-2 rounded-lg border border-line px-4 font-semibold text-ink hover:border-white/25 hover:bg-white/5"
                  href={REPO}
                >
                  Run the full tool from the source code
                  <span aria-hidden="true">→</span>
                </a>
              </div>
              <div>
                <h3 className="font-serif text-2xl font-normal tracking-[-0.01em]">Honest limits</h3>
                <ul className="mt-3 divide-y divide-line border-y border-line leading-relaxed text-muted [&>li]:py-3">
                  <li>It matches a tumour to known patterns. It cannot find new ones.</li>
                  <li>
                    Patterns of unknown cause (<Term def="sbs">SBS5</Term>, SBS40a) and look-alike patterns can swap shares with each
                    other, so they are grouped and labelled.
                  </li>
                  <li>
                    <Term def="exome">Exome</Term> data only, and a short list of signatures per cancer type, chosen from published
                    prevalence.
                  </li>
                  <li>
                    A pattern consistent with tobacco does not show that a person smoked. These results describe
                    DNA, not people, and are not for diagnosis or treatment.
                  </li>
                </ul>
              </div>
            </Stagger>
          </div>
        </section>

        <section id="light" className="scroll-mt-4 border-t border-line">
          <div className={`${SECTION} grid grid-cols-1 gap-12 md:grid-cols-2 md:gap-16 [&>*]:min-w-0`}>
            <div>
              <RevealHeading className={H2}>About the light in the picture</RevealHeading>
              <p className={LEAD}>
                The light is a picture of the idea, not data: the six kinds of DNA letter change, coloured as in
                the charts.
              </p>
              <ul className="mt-6 flex flex-wrap gap-2" aria-label="The six kinds of DNA letter change">
                {SUB_ORDER.map((c) => (
                  <li
                    key={c}
                    className="inline-flex h-9 items-center gap-2 rounded-full border border-line bg-chip px-3 text-sm font-semibold tabular-nums"
                  >
                    <i aria-hidden="true" className="size-2.5 rounded-[3px]" style={{ background: SUB_COLOURS[c] }} />
                    {c}
                  </li>
                ))}
              </ul>
            </div>
            <div id="run">
              <RevealHeading className={H2}>Run it yourself</RevealHeading>
              <p className={LEAD}>
                The full tool takes your own mutation file and runs on your computer or in a Codespace. Start by
                copying the code:
              </p>
              <CopyCommand text={`git clone ${REPO}`} />
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </>
  );
}

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <li className="border-t border-line pt-5">
      <span aria-hidden="true" className="font-serif text-3xl leading-none text-dim tabular-nums">
        {n}
      </span>
      <h3 className="mt-4 font-semibold">{title}</h3>
      <p className="mt-2 leading-relaxed text-muted">{children}</p>
    </li>
  );
}

