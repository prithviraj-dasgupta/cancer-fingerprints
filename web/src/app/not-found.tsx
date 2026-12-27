import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteNav } from "@/components/SiteNav";
import { LEAD } from "@/lib/ui";

export const metadata: Metadata = { title: "Page not found · Cancer Fingerprints" };

export default function NotFound() {
  return (
    <>
      <div className="hero hero-bar">
        <SiteNav />
      </div>
      <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-20 md:py-28">
        <h1 className="font-serif text-[clamp(2.4rem,5.4vw,4rem)] leading-[1.02] font-normal tracking-[-0.03em]">
          Page not found
        </h1>
        <p className={LEAD}>There is nothing at this address. The tumours are on the home page.</p>
        <Link
          href="/#explore"
          className="press mt-8 inline-flex h-12 items-center rounded-lg bg-ink px-5 font-semibold text-paper hover:bg-white"
        >
          Explore real tumours
        </Link>
      </main>
      <SiteFooter />
    </>
  );
}
