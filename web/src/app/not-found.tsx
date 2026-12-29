import type { Metadata } from "next";
import Link from "next/link";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";

export const metadata: Metadata = { title: "Page not found | Cancer Fingerprints" };

export default function NotFound() {
  return (
    <>
      <Header />
      <main id="main" className="science">
        <section className="wrap">
          <h1>Page not found</h1>
          <p className="lede">There is nothing at this address.</p>
          <Link href="/" className="button">
            Go to the home page
          </Link>
        </section>
      </main>
      <Footer />
    </>
  );
}
