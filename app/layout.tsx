import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { ClerkProvider } from "@clerk/nextjs";
import { publicEnv } from "@/lib/env";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], display: "swap" });

const siteUrl = publicEnv.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
const description =
  "Get alerted the moment prop firms change their rules, fees, or payouts. Monitor 50+ prop firms with health scores and AI change summaries.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "PropFirmWatch — Prop Firm Rule Change Alerts & Health Scores",
    template: "%s · PropFirmWatch",
  },
  description,
  applicationName: "PropFirmWatch",
  keywords: [
    "prop firm",
    "prop trading",
    "FTMO",
    "Topstep",
    "rule change",
    "drawdown",
    "payout",
    "trading evaluation",
    "prop firm health",
  ],
  authors: [{ name: "PropFirmWatch" }],
  robots: { index: true, follow: true },
  openGraph: {
    type: "website",
    url: siteUrl,
    siteName: "PropFirmWatch",
    title: "PropFirmWatch — Prop Firm Rule Change Alerts & Health Scores",
    description,
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "PropFirmWatch",
    description,
  },
  alternates: { canonical: siteUrl },
};

export const viewport: Viewport = {
  themeColor: "#15803d",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <ClerkProvider>
      <html lang="en">
        <body className={inter.className}>{children}</body>
      </html>
    </ClerkProvider>
  );
}
