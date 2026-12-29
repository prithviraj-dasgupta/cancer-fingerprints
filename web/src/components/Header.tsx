import Link from "next/link";
import { Logo } from "./Logo";
import { TourButton } from "./Tour";

export function Header({ tour = false }: { tour?: boolean }) {
  return (
    <header className="top wrap">
      <Link href="/" className="brand">
        <Logo size={26} />
        Cancer Fingerprints
      </Link>
      <nav aria-label="Pages">
        {tour && <TourButton />}
        <Link href="/how">The science</Link>
      </nav>
    </header>
  );
}
