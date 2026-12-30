import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans_Arabic, Inter } from "next/font/google";
import "./globals.css";
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const arabic = IBM_Plex_Sans_Arabic({ subsets: ["arabic"], weight: ["400", "500", "600", "700"], variable: "--font-arabic", display: "swap" });
const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "https://ilearna-lms.vercel.app";
export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: "iLearna — Industrial Learning Association LMS", template: "%s · iLearna" },
  description: "iLearna LMS: recorded courses, live one-to-one and small-group sessions, Basic to Expert tracks, instructors and consultants for Oil & Gas, Cement and Petrochemicals. العربية · English · Deutsch.",
  keywords: ["HAZOP course","process safety training","industrial LMS","Oil and Gas training","Cement training","Prozesssicherheit Kurs","دورات سلامة العمليات"],
  authors: [{ name: "Ibrahim Abdo" }], creator: "Ibrahim Abdo", category: "education",
  alternates: { canonical: "/" },
  openGraph: { title: "iLearna — Optimize Your Learning & Lead Your Industry", description: "Recorded & live industrial courses, tracks, instructors and consultants. العربية · English · Deutsch.", url: SITE, siteName: "iLearna", locale: "en_US", alternateLocale: ["ar_EG","de_DE"], type: "website" },
  twitter: { card: "summary_large_image", title: "iLearna — Industrial Learning", description: "HAZOP, process safety, asset integrity: recorded, live and track learning." },
  robots: { index: true, follow: true },
};
export const viewport: Viewport = { themeColor: "#ffffff" };
const jsonLd = { "@context": "https://schema.org", "@type": "WebApplication", name: "iLearna LMS", url: SITE,
  applicationCategory: "EducationalApplication", operatingSystem: "Web", inLanguage: ["ar","en","de"],
  description: "Industrial learning management system: recorded and live courses, tracks, instructors, consultants, blogs and community.",
  offers: { "@type": "Offer", price: "0", priceCurrency: "EUR" }, author: { "@type": "Person", name: "Ibrahim Abdo" } };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (<html lang="en" className={`${inter.variable} ${arabic.variable}`}><body className="font-sans">
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
    {children}</body></html>);
}
