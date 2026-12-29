import Link from "next/link";
import { LINKEDIN, REPO } from "@/lib/ui";

export function Footer() {
  return (
    <footer className="foot wrap">
      <p>
        Made by Prithviraj Dasgupta, MSc Cancer Biology &amp; Therapeutics. For learning only. It is not a medical test,
        and it can&rsquo;t tell you anything about your own health.
      </p>
      <nav aria-label="More">
        <Link href="/how">The science</Link>
        <a href={LINKEDIN}>LinkedIn</a>
        <a href={REPO}>Code on GitHub</a>
      </nav>
      <p className="quiet">Visits are counted anonymously with Vercel Web Analytics.</p>
    </footer>
  );
}
