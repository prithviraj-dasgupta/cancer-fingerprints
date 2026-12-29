import Link from "next/link";
import { Logo } from "./Logo";

export function Header() {
  return (
    <header className="top wrap">
      <Link href="/" className="brand">
        <Logo size={26} />
        Cancer Fingerprints
      </Link>
      <nav aria-label="Pages">
        <Link href="/how">The science</Link>
      </nav>
    </header>
  );
}
