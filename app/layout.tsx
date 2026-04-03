import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { ClerkProvider } from "@clerk/nextjs";
import "./globals.css";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "PropFirmWatch — Prop Firm Rule Change Alerts & Health Scores",
  description: "Get alerted the moment prop firms change their rules, fees, or payouts. Never get blindsided again. For serious prop traders.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <ClerkProvider>
      <html lang="en"><body className={inter.className}>{children}</body></html>
    </ClerkProvider>
  );
}
