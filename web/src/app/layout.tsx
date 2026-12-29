import type { Metadata, Viewport } from "next";
import { Atkinson_Hyperlegible_Next } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";

// drawn by the Braille Institute so that letters are hard to mix up, which suits a page about reading letters
const atkinson = Atkinson_Hyperlegible_Next({ variable: "--font-atkinson", subsets: ["latin"], weight: "variable" });

export const viewport: Viewport = {
  themeColor: "#f2f5f8",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  colorScheme: "light",
};

export const metadata: Metadata = {
  metadataBase: new URL("https://cancer-fingerprints.vercel.app"),
  title: "Cancer Fingerprints: DNA remembers what damaged it",
  description:
    "Smoke, sunlight and getting older each damage DNA in their own way. Damage some yourself, then work out what happened to real tumours. For learning only.",
  openGraph: {
    title: "Cancer Fingerprints",
    description:
      "DNA remembers what damaged it. Damage some yourself, then work out what happened to real tumours.",
    url: "/",
    type: "website",
  },
  twitter: { card: "summary_large_image" },
  appleWebApp: { capable: true, title: "Fingerprints", statusBarStyle: "default" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={atkinson.variable}>
      <body>
        <a className="skip" href="#main">
          Skip to the page
        </a>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
