import Explorer from "@/components/Explorer";
import Findings from "@/components/Findings";
import { Logo } from "@/components/Logo";
import { DecodeHeading, Odometer, RevealHeading, Stagger } from "@/components/Motion";
import PrismHero, { type HeroTab } from "@/components/PrismHero";
import gallery from "../../public/gallery.json";
import type { Gallery } from "@/lib/types";

const REPO = "https://github.com/prithviraj-dasgupta/cancer-fingerprints";
const g = gallery as unknown as Gallery;
const pc = (x: number) => `${Math.round(100 * x)}%`;
const v = g.validation;

// one type scale for every section: a serif headline, one supporting line, then the section's visual
const H2 = "font-serif text-[clamp(2rem,4.4vw,3rem)] leading-[1.06] font-normal tracking-[-0.025em] text-balance";
const LEAD = "mt-4 max-w-2xl text-lg leading-relaxed text-pretty text-muted";
const SECTION = "mx-auto max-w-6xl px-5 py-20 md:py-28";

// Hero examples: every number comes from the same validation results shown in "What it found".
const heroTabs: HeroTab[] = [
  {
    label: "Lung",
    text: `Smokers' lung tumours: median ${pc(v.lung.median1)} tobacco pattern, against ${pc(v.lung.median2)} in never-smokers.`,
    preset: "lung-smoker",
  },
  {
    label: "Skin",
    text: `Melanomas: the UV-light patterns explain a median ${pc(v.mel.median)} of the mutations.`,
    preset: "skin",
  },
  {
    label: "Bowel",
    text: `Repair-defect bowel tumours: median ${pc(v.crc.median1)} mismatch-repair pattern, against ${pc(v.crc.median2)} when repair works.`,
    preset: "bowel-msi",
  },
  { label: "Run it yourself", text: `git clone ${REPO}`, copy: true },
];

export default function Home() {
  return (
    <>
      <PrismHero tabs={heroTabs} repo={REPO} />

      <main className="flex-1">
        <section id="explore" className="mx-auto max-w-6xl scroll-mt-4 px-5 pt-20 pb-10 md:pt-28">
          <DecodeHeading
            className="max-w-3xl font-serif text-[clamp(2.4rem,5.4vw,4rem)] leading-[1.02] font-normal tracking-[-0.03em]"
            text="Every cancer leaves fingerprints in its DNA."
          />
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-pretty text-muted">
            Sunlight, tobacco smoke and faulty DNA repair each damage DNA in their own way. Count a tumour&apos;s
            mutations carefully and those habits show up as patterns, a bit like fingerprints at a crime scene.
            Pick a real tumour below and see what its pattern is most consistent with.
          </p>
          <Stagger as="dl" className="mt-10 grid grid-cols-2 gap-x-8 gap-y-5 border-t border-line pt-6 text-sm sm:flex sm:flex-wrap sm:gap-x-12">
            <Fact term="Real TCGA tumours" value={<Odometer value={g.tumours.length.toLocaleString("en-GB")} />} />
            <Fact term="Cancer types" value="Lung, skin, bowel" />
            <Fact term="Known patterns" value="COSMIC v3.4" />
            <Fact term="Wording" value="“consistent with”, never “caused by”" wide />
          </Stagger>
        </section>

        <section className="mx-auto max-w-6xl px-5 pb-20 md:pb-28" aria-label="Tumour explorer">
          <Explorer />
        </section>

        <section id="findings" className="scroll-mt-4 border-t border-line bg-surface">
          <div className={SECTION}>
            <RevealHeading className={H2}>Does it find what biology says it should?</RevealHeading>
            <p className={LEAD}>
              Three checks, fixed before the results were seen. Each dot is one tumour. The numbers are consistent
              with the expected biology. They do not prove the cause of any single tumour.
            </p>
            <Findings g={g} />
          </div>
        </section>

        <section id="how" className="scroll-mt-4 border-t border-line">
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
                Researchers have catalogued the patterns left by specific processes. This is the COSMIC reference
                set.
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
                    Patterns of unknown cause (SBS5, SBS40a) and look-alike patterns can swap shares with each
                    other, so they are grouped and labelled.
                  </li>
                  <li>
                    Exome data only, and a short list of signatures per cancer type, chosen from published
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
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 pt-14 pb-[calc(3.5rem+env(safe-area-inset-bottom,0px))] text-sm md:grid-cols-[1fr_1.5fr] md:gap-16">
          <div>
            <a href="#" className="press inline-flex items-center gap-3 text-ink">
              <Logo size={22} />
              <span className="font-serif text-xl">Cancer Fingerprints</span>
            </a>
            <p className="mt-4 leading-relaxed text-muted">
              Built by Prithviraj Dasgupta, MSc Cancer Biology &amp; Therapeutics. Code under the MIT licence.
              Research and education only, not a medical device.
            </p>
            <div className="mt-5 flex gap-2">
              <a
                className="press inline-flex h-10 items-center rounded-lg border border-line px-3.5 font-semibold text-ink hover:border-white/25 hover:bg-white/5 pointer-coarse:h-11"
                href={REPO}
              >
                Source on GitHub
              </a>
              <a
                className="press inline-flex h-10 items-center rounded-lg px-3.5 font-semibold text-muted hover:text-ink pointer-coarse:h-11"
                href="#"
              >
                Back to top ↑
              </a>
            </div>
          </div>
          <div className="space-y-3 text-xs leading-relaxed text-dim md:pt-1">
            <p>
              <span className="text-muted">Data:</span> TCGA open-access somatic mutations via the NCI Genomic Data
              Commons (GRCh38, exome).
            </p>
            <p>
              <span className="text-muted">Signatures:</span> COSMIC v3.4, Sondka et al. 2024 (Nucleic Acids Res
              52:D1210); Alexandrov et al. 2020 (Nature 578:94).
            </p>
            <p>
              <span className="text-muted">Fitting:</span> non-negative least squares, a refit to a published
              reference, not a machine-learning model.
            </p>
          </div>
        </div>
      </footer>
    </>
  );
}

function Fact({ term, value, wide }: { term: string; value: React.ReactNode; wide?: boolean }) {
  return (
    <div className={wide ? "col-span-2" : undefined}>
      <dt className="text-dim">{term}</dt>
      <dd className="mt-1 text-lg font-semibold tabular-nums">{value}</dd>
    </div>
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
