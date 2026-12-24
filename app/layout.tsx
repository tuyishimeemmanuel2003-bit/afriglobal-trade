import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "TE | AfriGlobal Trade — Verified Global B2B Trade & Cargo Tracking",
  description:
    "Connect with verified African and global exporters, suppliers, and buyers. Protected B2B deal rooms, 3% broker escrow protection, and real-time cargo arrival tracking.",
  keywords: [
    "AfriGlobal Trade",
    "B2B trade Africa",
    "Rwanda exporters",
    "global suppliers",
    "commodity trading",
    "cargo arrival tracking",
    "TE Brokerage",
  ],
  openGraph: {
    title: "TE | AfriGlobal Trade — Verified Global B2B Trade",
    description:
      "Verified global suppliers & buyers with protected deal rooms and real-time shipment arrival tracking.",
    url: ["https://", "afriglobal-trade.vercel.app"].join(""),

    siteName: "TE | AfriGlobal Trade",
    type: "website",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
