"use client";

import Link from "next/link";
import { useCollapsible } from "@astryxdesign/core/Collapsible";
import { useEffect, useRef } from "react";
import { Logo } from "./Logo";

import { REPO } from "@/lib/ui";

const NAV = [
  { href: "/#explore", label: "Explore" },
  { href: "/#findings", label: "What it found" },
  { href: "/how", label: "How it works" },
];

/** The top bar, shared by the home page (inside the hero) and /how. Styled by the .hero .nav rules. */
export function SiteNav() {
  // Astryx's collapsible state machine drives the phone menu (aria-expanded and aria-controls come from it)
  const { isOpen: menu, setIsOpen: setMenu, triggerProps, regionProps } = useCollapsible({
    isCollapsible: { defaultIsOpen: false },
  });

  const bar = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!menu) return;
    const close = (e: KeyboardEvent) => e.key === "Escape" && setMenu(false);
    const outside = (e: PointerEvent) => !bar.current?.contains(e.target as Node) && setMenu(false);
    window.addEventListener("keydown", close);
    window.addEventListener("pointerdown", outside);
    return () => {
      window.removeEventListener("keydown", close);
      window.removeEventListener("pointerdown", outside);
    };
  }, [menu, setMenu]);

  return (
    <header className="nav" ref={bar}>
      <div className="brand">
        <Link href="/" aria-label="Cancer Fingerprints, home" className="brand-mark">
          <Logo size={24} mono />
        </Link>
        <span className="brand-slash">/</span>
        <Link href="/" className="brand-name">
          fingerprints
        </Link>
        <nav className="links" aria-label="Sections">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href}>
              {n.label}
            </Link>
          ))}
        </nav>
      </div>
      <div className="right">
        <Link className="ask" href="/#explore">
          Explore tumours
        </Link>
        <a className="icon-btn" href={REPO} aria-label="Source code on GitHub">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.1.79-.25.79-.56v-2c-3.2.7-3.87-1.37-3.87-1.37-.52-1.33-1.28-1.68-1.28-1.68-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.03 1.76 2.69 1.25 3.35.96.1-.74.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.68 0-1.25.45-2.28 1.18-3.08-.12-.29-.51-1.46.11-3.04 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.62 1.58.23 2.75.11 3.04.74.8 1.18 1.83 1.18 3.08 0 4.41-2.69 5.38-5.25 5.67.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
          </svg>
        </a>
        <button
          className="icon-btn menu"
          aria-label={menu ? "Close menu" : "Open menu"}
          {...triggerProps}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
            <path d={menu ? "M6 6l12 12M18 6 6 18" : "M4 8h16M4 16h16"} />
          </svg>
        </button>
      </div>
      {menu && (
        <nav {...regionProps} className="menu-panel" aria-label="Sections">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} onClick={() => setMenu(false)}>
              {n.label}
            </Link>
          ))}
          <a href={REPO}>Source code</a>
        </nav>
      )}
    </header>
  );
}
