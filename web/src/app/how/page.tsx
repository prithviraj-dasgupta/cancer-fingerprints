import type { Metadata } from "next";
import { CopyCommand } from "@/components/CopyCommand";
import Findings from "@/components/Findings";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import type { Gallery } from "@/lib/types";
import { CDC, CRUK, NCI, NG, REPO } from "@/lib/ui";
import gallery from "../../../public/gallery.json";

const g = gallery as unknown as Gallery;

export const metadata: Metadata = {
  title: "The science behind Cancer Fingerprints",
  description:
    "How Cancer Fingerprints compares a tumour’s mutations with known mutational signatures, how well it works, and where it falls short. Education and research only.",
  alternates: { canonical: "/how" },
};

export default function How() {
  return (
    <>
      <Header />
      <main id="main" className="science">
        <section className="wrap">
          <h1>The science</h1>
          <p className="lede">
            The home page keeps things simple. This page has the method, the evidence and the weak spots, with the proper
            names for things.
          </p>
        </section>

        <section className="wrap part">
          <h2>How it works</h2>
          <div className="part-body">
          <ol className="steps">
            <li>
              <h3>Count the mutations</h3>
              <p>
                Each single-letter change is filed under one of 96 types: which letter changed (counted from the C or T
                side of the DNA, by convention) and the letters on either side of it.
              </p>
            </li>
            <li>
              <h3>Compare with known patterns</h3>
              <p>
                Researchers have catalogued the patterns that specific processes leave, called mutational signatures. We
                use the COSMIC reference set, version 3.4, adjusted for exome data, with a short list per cancer type.
              </p>
            </li>
            <li>
              <h3>Find the best mix</h3>
              <p>
                Non-negative least squares finds the mix of signatures that rebuilds the tumour&rsquo;s own pattern most
                closely. It is standard maths, not a trained AI model.
              </p>
            </li>
            <li>
              <h3>Say how sure we are</h3>
              <p>
                If the rebuilt pattern isn&rsquo;t close enough to the real one (cosine similarity under 0.90), the tumour
                gets a warning.
              </p>
            </li>
          </ol>
          </div>
        </section>

        <section id="findings" className="wrap part">
          <h2>Does it find what biology says it should?</h2>
          <div className="part-body">
          <p className="lede">
            Three checks, fixed before the results were seen. Each dot is one tumour. The numbers fit the expected
            biology. They don&rsquo;t prove the cause of any single tumour.
          </p>
          <Findings g={g} />
          </div>
        </section>

        <section id="limits" className="wrap part">
          <h2>Weak spots</h2>
          <div className="part-body">
          <ul className="plain-list">
            <li>It matches a tumour to known signatures. It can&rsquo;t discover new ones.</li>
            <li>
              Signatures with no known cause (SBS5, SBS40a) and ones that look alike can swap shares with each other, so
              the home page groups them as &ldquo;ageing and unexplained&rdquo;.
            </li>
            <li>Only the protein-coding part of the DNA (the exome) was read, so there are fewer mutations to go on.</li>
            <li>
              &ldquo;Smoker&rdquo; here means a current smoker, or someone who quit within the last 15 years. Smoking
              records can be wrong.
            </li>
            <li>A pattern that matches tobacco doesn&rsquo;t show that a person smoked.</li>
          </ul>
          </div>
        </section>

        <section className="wrap part">
          <h2>What is real on the home page, and what is a drawing</h2>
          <div className="part-body">
          <ul className="plain-list">
            <li>
              <b>The fingerprint is a drawing.</b> Its ridges and healthy letters are the same every time. In a
              tumour&rsquo;s print, the coloured area is the real share of mutations matched to each cause. Where the
              colours sit means nothing.
            </li>
            <li>
              <b>The growing tumour is a drawing.</b> It is simplified and sped up. Real tumours usually take years to
              grow and hold far more cells, and their cells pick up new damage along the way.
            </li>
            <li>
              <b>The damage buttons are a simulation.</b> The mix of swaps follows the average of clear-cut real tumours.
              The number of changes is made up.
            </li>
            <li>
              <b>The game uses real tumours,</b> chosen because they are clear. The suspects&rsquo; patterns are averages
              of clear TCGA tumours, not COSMIC&rsquo;s reference signatures.
            </li>
            <li>
              <b>The non-smoker in the game is not typical.</b> Its tumour is led by APOBEC enzymes. In most
              non-smokers&rsquo; lung tumours here, that isn&rsquo;t the largest share.
            </li>
          </ul>
          </div>
        </section>

        <section id="run" className="wrap part">
          <h2>Run it on your own data</h2>
          <div className="part-body">
          <p className="lede">
            You can&rsquo;t upload a tumour here, because COSMIC&rsquo;s terms don&rsquo;t allow its data on a free public
            website. The full tool is open source and runs on your own computer.
          </p>
          <CopyCommand text={`git clone ${REPO}`} />
          </div>
        </section>

        <section className="wrap part">
          <h2>Sources</h2>
          <div className="part-body">
          <ul className="plain-list">
            <li>Tumours: TCGA open-access somatic mutations, from the NCI Genomic Data Commons (GRCh38, exome).</li>
            <li>
              Signatures: COSMIC v3.4. Sondka et al. 2024, Nucleic Acids Research 52:D1210. Alexandrov et al. 2020, Nature
              578:94.
            </li>
            <li>
              Health facts on the home page: how damage leads to cancer, <a href={NCI}>US National Cancer Institute</a>.
              Lung cancer in people who never smoked, <a href={CDC}>CDC</a>. Broken DNA repair and treatment,{" "}
              <a href={CRUK}>Cancer Research UK</a>.
            </li>
            <li>
              Aristolochic acid in liver cancer:{" "}
              <a href={NG}>Ng et al. 2017, Science Translational Medicine 9:eaan6446</a>. That is a separate study. Liver cancer isn&rsquo;t in this collection.
            </li>
            <li>Code: MIT licence.</li>
          </ul>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
