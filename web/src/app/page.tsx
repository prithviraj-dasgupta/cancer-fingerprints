import Explorer from "@/components/Explorer";
import Findings from "@/components/Findings";
import { DecodeHeading, Odometer, RevealHeading } from "@/components/Motion";
import PrismHero, { type HeroTab } from "@/components/PrismHero";
import gallery from "../../public/gallery.json";
import type { Gallery } from "@/lib/types";

const REPO = "https://github.com/prithviraj-dasgupta/cancer-fingerprints";
const g = gallery as unknown as Gallery;
const pc = (x: number) => `${Math.round(100 * x)}%`;
const v = g.validation;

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
        <section id="explore" className="mx-auto max-w-6xl scroll-mt-4 px-5 pt-20 pb-10">
          <DecodeHeading
            className="max-w-3xl font-serif text-[clamp(2.25rem,5vw,3.75rem)] leading-[1.02] font-normal tracking-[-0.03em]"
            text="Every cancer leaves fingerprints in its DNA."
          />
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-muted">
            Sunlight, tobacco smoke and faulty DNA repair each damage DNA in their own way. Count a tumour&apos;s
            mutations carefully and those habits show up as patterns, a bit like fingerprints at a crime scene.
            Pick a real tumour below and see what its pattern is most consistent with.
          </p>
          <dl className="mt-8 flex flex-wrap gap-x-10 gap-y-3 text-sm">
            <Fact term="Real TCGA tumours" value={<Odometer value={g.tumours.length.toLocaleString("en-GB")} />} />
            <Fact term="Cancer types" value="Lung, skin, bowel" />
            <Fact term="Known patterns" value="COSMIC v3.4" />
            <Fact term="Wording" value="“consistent with”, never “caused by”" />
          </dl>
        </section>

        <section className="mx-auto max-w-6xl px-5 pb-20" aria-label="Tumour explorer">
          <Explorer />
        </section>

        <section id="findings" className="border-t border-line bg-surface">
          <div className="mx-auto max-w-6xl px-5 py-16">
            <RevealHeading className="font-serif text-4xl font-normal tracking-[-0.02em]">Does it find what biology says it should?</RevealHeading>
            <p className="mt-3 max-w-2xl leading-relaxed text-muted">
              Three checks, fixed before the results were seen. Each dot is one tumour. The numbers are consistent
              with the expected biology. They do not prove the cause of any single tumour.
            </p>
            <Findings g={g} />
          </div>
        </section>

        <section id="how" className="border-t border-line">
          <div className="mx-auto grid max-w-6xl gap-10 px-5 py-16 md:grid-cols-[1fr_2fr]">
            <div>
              <RevealHeading className="font-serif text-4xl font-normal tracking-[-0.02em]">How a fingerprint is read</RevealHeading>
              <p className="mt-3 leading-relaxed text-muted">
                No black box and no trained AI model. The method is a standard, checkable piece of maths.
              </p>
            </div>
            <ol className="grid gap-6 sm:grid-cols-2">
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
            </ol>
          </div>
        </section>

        <section id="limits" className="border-t border-line bg-surface">
          <div className="mx-auto max-w-6xl px-5 py-16">
            <RevealHeading className="font-serif text-4xl font-normal tracking-[-0.02em]">What this can and cannot do</RevealHeading>
            <div className="mt-10 grid gap-10 md:grid-cols-2">
              <div>
                <h3 className="text-lg font-bold">Why you cannot upload your own tumour here</h3>
                <p className="mt-2 leading-relaxed text-muted">
                  The reference patterns come from COSMIC, whose terms do not allow its data to be put on a free,
                  public website. So this page shows precomputed results for real tumours from the public TCGA
                  project and contains no COSMIC data. The full tool, which does take an uploaded file, is open
                  source and runs on your own computer or in your own Codespace.
                </p>
                <a
                  className="mt-4 inline-block font-semibold text-ink underline underline-offset-2"
                  href={REPO}
                >
                  Run the full tool from the source code
                </a>
              </div>
              <div>
                <h3 className="text-lg font-bold">Honest limits</h3>
                <ul className="mt-2 list-disc space-y-2 pl-5 leading-relaxed text-muted">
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
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto max-w-6xl space-y-3 px-5 py-8 text-sm text-muted">
          <p>
            Data: TCGA open-access somatic mutations via the NCI Genomic Data Commons (GRCh38, exome). Signatures:
            COSMIC v3.4, Sondka et al. 2024 (Nucleic Acids Res 52:D1210); Alexandrov et al. 2020 (Nature 578:94).
            Fitting: non-negative least squares, a refit to a published reference, not a machine-learning model.
          </p>
          <p>
            Built by Prithviraj Dasgupta, MSc Cancer Biology &amp; Therapeutics. Code under the MIT licence;{" "}
            <a className="underline underline-offset-2" href={REPO}>
              source on GitHub
            </a>
            . Research and education only, not a medical device.
          </p>
        </div>
      </footer>
    </>
  );
}

function Fact({ term, value }: { term: string; value: React.ReactNode }) {
  return (
    <div>
      <dt className="text-muted">{term}</dt>
      <dd className="text-lg font-bold">{value}</dd>
    </div>
  );
}

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <li className="flex gap-4">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-line bg-chip text-sm font-semibold text-ink">
        {n}
      </span>
      <div>
        <h3 className="font-bold">{title}</h3>
        <p className="mt-1 leading-relaxed text-muted">{children}</p>
      </div>
    </li>
  );
}
