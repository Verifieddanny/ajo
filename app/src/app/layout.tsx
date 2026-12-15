import type { Metadata, Viewport } from "next";
import { SITE_URL } from "@/lib/config";
import { Bricolage_Grotesque, Caveat, Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
  axes: ["wdth", "opsz"],
});
const geist = Geist({ variable: "--font-geist", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
const caveat = Caveat({ variable: "--font-caveat", subsets: ["latin"], weight: ["500", "700"] });

const TITLE = "Ajo · Save together. Nobody holds the money.";
const DESCRIPTION =
  "Ajo runs rotating savings circles (ajo, esusu, susu) on Stellar. Contributions auto-debit in USDC, collateral covers missed payments, and every member builds an on-chain savings record.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: TITLE, template: "%s · Ajo" },
  description: DESCRIPTION,
  applicationName: "Ajo",
  keywords: ["ajo", "esusu", "susu", "rotating savings", "ROSCA", "Stellar", "Soroban", "USDC", "savings circle", "Nigeria"],
  icons: { icon: "/icon.svg" },
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: "/",
    siteName: "Ajo",
    title: TITLE,
    description: DESCRIPTION,
    locale: "en_NG",
    images: [{ url: "/og.png", width: 1200, height: 630, alt: "Ajo: Save together. Nobody holds the money. Rotating savings on Stellar." }],
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
    images: ["/og.png"],
  },
};

export const viewport: Viewport = { themeColor: "#FBF6EE" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${bricolage.variable} ${geist.variable} ${geistMono.variable} ${caveat.variable}`}
    >
      <body className="min-h-screen">{children}</body>
    </html>
  );
}
