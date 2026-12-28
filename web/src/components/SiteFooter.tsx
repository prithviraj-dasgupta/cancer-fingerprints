import Link from "next/link";
import { Logo } from "./Logo";
import { LINKEDIN, REPO } from "@/lib/ui";

export function SiteFooter() {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 pt-14 pb-[calc(3.5rem+env(safe-area-inset-bottom,0px))] text-sm md:grid-cols-[1fr_1.5fr] md:gap-16">
        <div>
          <Link href="/" className="press inline-flex items-center gap-3 text-ink">
            <Logo size={22} />
            <span className="font-serif text-xl">Cancer Fingerprints</span>
          </Link>
          <p className="mt-4 leading-relaxed text-muted">
            Built by Prithviraj Dasgupta, MSc Cancer Biology &amp; Therapeutics. Code under the MIT licence.
            Research and education only, not a medical device.
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            <a
              className="press inline-flex h-10 items-center rounded-lg border border-line px-3.5 font-semibold text-ink hover:border-white/25 hover:bg-white/5 pointer-coarse:h-11"
              href={LINKEDIN}
            >
              LinkedIn
            </a>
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
        <div className="space-y-3 text-sm leading-relaxed text-dim md:pt-1 md:text-xs">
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
          <p>
            <span className="text-muted">Visits:</span> counted anonymously with Vercel Web Analytics.
          </p>
        </div>
      </div>
    </footer>
  );
}
