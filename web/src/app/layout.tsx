import type { Metadata, Viewport } from "next";
import { Geist, Newsreader } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";

const geist = Geist({
  variable: "--font-geist",
  subsets: ["latin"],
  weight: "variable",
});

const newsreader = Newsreader({
  variable: "--font-newsreader",
  subsets: ["latin"],
  weight: "variable",
  axes: ["opsz"],
});

export const viewport: Viewport = {
  themeColor: "#151517",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  colorScheme: "dark",
};

export const metadata: Metadata = {
  metadataBase: new URL("https://cancer-fingerprints.vercel.app"),
  title: "Cancer Fingerprints: what left its mark on a tumour's DNA?",
  description:
    "Explore real tumours and see, in plain English, which causes (tobacco, sunlight, a broken DNA spell-checker) their mutation patterns point to. Education and research only.",
  openGraph: {
    title: "Cancer Fingerprints",
    description:
      "Tumours carry mutation patterns like fingerprints at a crime scene. Explore real TCGA tumours and what their patterns point to. Education only.",
    url: "/",
    type: "website",
  },
  twitter: { card: "summary_large_image" },
  // installed from the home screen on iPhone: full screen, dark status bar over the page
  appleWebApp: { capable: true, title: "Fingerprints", statusBarStyle: "black-translucent" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geist.variable} ${newsreader.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col font-sans">
        {children}
        <Analytics />
      </body>
    </html>
  );
}
