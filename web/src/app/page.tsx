import { Footer } from "@/components/Footer";
import Game from "@/components/Game";
import { Growth } from "@/components/Growth";
import { Header } from "@/components/Header";
import Lab from "@/components/Lab";
import { Print } from "@/components/Print";
import Tour from "@/components/Tour";
import Tumours from "@/components/Tumours";
import { lungDots } from "@/lib/findings";
import { openableCount } from "@/lib/presets";
import { cases, references } from "@/lib/references";
import { pct } from "@/lib/summary";
import type { Gallery } from "@/lib/types";
import { CDC, CRUK, NG } from "@/lib/ui";
import gallery from "../../public/gallery.json";

const g = gallery as unknown as Gallery;

export default function Home() {
  const { tobacco, uv, mmr, background } = references(g);
  const lung = g.validation.lung;
  const { neverHigh, neverN } = lungDots(g);
  return (
    <>
      <Header tour />
      <Tour />
      <main id="main">
        <Lab patterns={{ tobacco, uv, background }} />

        <section id="play" className="wrap part">
          <div className="begin">
            <div className="intro">
              <h2>Now work backwards</h2>
              <p>
                When damage builds up in the wrong places, a cell can start to grow out of control. That is how a tumour
                begins.
              </p>
            </div>
            <Growth />
            <div className="intro">
              <p>
                Here is a real one. We counted every changed letter in its DNA and sorted the changes into 96 kinds, one
                bar for each. Tall bars are changes that happened a lot. Which cause leaves the same pattern?
              </p>
            </div>
          </div>
          <Game refs={{ tobacco, uv, mmr }} rounds={cases(g)} />
        </section>

        <section className="night">
          <div className="wrap">
            <h2>You don&rsquo;t have to smoke to get lung cancer</h2>
            <div className="two">
              <figure className="card">
                <Print
                  ink="#f2f5f8"
                  tint="#ff5b3a"
                  groups={[
                    ["tobacco", lung.median1],
                    ["rest", 1 - lung.median1],
                  ]}
                  label={`Fingerprint with ${pct(lung.median1)} of its letters coloured for smoke`}
                />
                <figcaption>
                  <b>{pct(lung.median1)}</b> matches smoke in the typical smoker&rsquo;s lung tumour
                </figcaption>
              </figure>
              <figure className="card">
                <Print
                  ink="#f2f5f8"
                  tint="#ff5b3a"
                  groups={[
                    ["rest", 1 - lung.median2],
                    ["tobacco", lung.median2],
                  ]}
                  label={`Fingerprint with ${pct(lung.median2)} of its letters coloured for smoke`}
                />
                <figcaption>
                  <b>{pct(lung.median2)}</b> matches smoke in the typical lung tumour of someone who never smoked
                </figcaption>
              </figure>
              <div className="night-words">
                <p>
                  In the US, <a href={CDC}>10 to 20 in every 100 lung cancers</a> are in people who never smoked, or
                  smoked fewer than 100 cigarettes in their life.
                </p>
                <p>
                  Other known causes include other people&rsquo;s smoke, air pollution, asbestos and radon, a natural
                  gas that can build up in homes. This site can&rsquo;t pick those out.
                </p>
                <p>
                  The split isn&rsquo;t perfect. {neverHigh} of the {neverN} non-smokers&rsquo; tumours here still carry a
                  fair amount of the smoke pattern, and this project can&rsquo;t say why.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section id="explore" className="wrap part">
          <div className="intro">
            <h2>Look at a real tumour</h2>
            <p>
              There are {openableCount(g).toLocaleString("en-GB")} here. Each one came from a real person whose tumour
              was studied for cancer research. Their names aren&rsquo;t in the data. The colours show how much of its damage matches each cause.
            </p>
          </div>
          <Tumours />
        </section>

        <section className="wrap part limits">
          <h2>Why scientists read DNA damage</h2>
          <ul>
            <li>
              <b>To find hidden causes</b>
              <p>
                A 2017 study read the DNA of 98 liver cancers from Taiwan. <a href={NG}>78% carried the mark</a> of
                aristolochic acid, a poison found in some herbal medicines. Clues like that show people what to avoid.
              </p>
            </li>
            <li>
              <b>To help choose a treatment</b>
              <p>
                Doctors can <a href={CRUK}>test some bowel cancers for broken DNA repair</a>. If they find it, drugs
                that help the immune system attack the cancer may be an option. They use hospital tests for this, not
                this site.
              </p>
            </li>
          </ul>
        </section>

        <section className="wrap part limits">
          <h2>What this can&rsquo;t tell you</h2>
          <ul>
            <li>
              <b>Why one person got cancer</b>
              <p>
                A match means the damage looks like the kind smoke or sunlight leaves.
                It isn&rsquo;t proof.
              </p>
            </li>
            <li>
              <b>Everything</b>
              <p>
                Some patterns turn up again and again, and nobody knows yet what makes them.
              </p>
            </li>
            <li>
              <b>Anything about you</b>
              <p>
                This isn&rsquo;t a medical test. If you&rsquo;re worried about your health, talk
                to a doctor.
              </p>
            </li>
          </ul>
        </section>
      </main>
      <Footer />
    </>
  );
}
