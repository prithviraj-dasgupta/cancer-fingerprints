import Explorer from "@/components/Explorer";
import Findings from "@/components/Findings";
import Link from "next/link";
import { DecodeHeading, Odometer, RevealHeading, Stagger } from "@/components/Motion";
import { SiteFooter } from "@/components/SiteFooter";
import { Term } from "@/components/Term";
import PrismHero from "@/components/PrismHero";
import gallery from "../../public/gallery.json";
import type { Gallery } from "@/lib/types";
import { H2, LEAD, SECTION } from "@/lib/ui";

const g = gallery as unknown as Gallery;
export default function Home() {
  return (
    <>
      <PrismHero />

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
            <Fact term="Known patterns" value={<><Term def="cosmic">COSMIC</Term> v3.4</>} />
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

        <section className="border-t border-line">
          <div className="mx-auto flex max-w-6xl flex-col gap-6 px-5 py-16 md:flex-row md:items-center md:justify-between md:py-20">
            <div>
              <h2 className="font-serif text-[1.75rem] leading-tight font-normal tracking-[-0.02em]">How it works, and its limits</h2>
              <p className="mt-2 max-w-xl leading-relaxed text-muted">
                The method step by step, what it cannot tell you, and how to run it on your own computer.
              </p>
            </div>
            <Link
              href="/how"
              className="press inline-flex h-12 shrink-0 items-center gap-2 self-start rounded-lg bg-ink px-5 font-semibold text-paper hover:bg-white md:self-auto"
            >
              Read how it works <span aria-hidden="true">→</span>
            </Link>
          </div>
        </section>
      </main>

      <SiteFooter />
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

