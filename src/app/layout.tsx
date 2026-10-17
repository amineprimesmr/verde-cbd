import type { Metadata } from "next";
import { Poppins, Space_Grotesk } from "next/font/google";
import "./globals.css";
import { SiteChrome } from "@/components/layout/site-chrome";
import { COMMERCE_ENABLED } from "@/lib/commerce";

const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  display: "swap",
});

const display = Space_Grotesk({
  variable: "--font-display-face",
  subsets: ["latin"],
  weight: ["500", "700"],
  display: "swap",
});

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export const metadata: Metadata = {
  robots: { index: COMMERCE_ENABLED, follow: COMMERCE_ENABLED },
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Impact Flower — Fleurs & résines CBD, Rennes",
    template: "%s | Impact Flower",
  },
  description:
    "Découvrez notre sélection de fleurs et pre-rolls CBD, résines et accessoires.",
  keywords: ["CBD", "pre-roll CBD", "résine CBD", "vape CBD", "e-liquide CBD", "chanvre", "France"],
  openGraph: {
    type: "website",
    locale: "fr_FR",
    siteName: "Impact Flower",
    title: "Impact Flower — Fleurs & résines CBD, Rennes",
    description:
      "Fleurs, pre-rolls, résines et accessoires CBD. Livraison offerte dès 70 €.",
    images: [{ url: "/images/hero/hero-desktop.jpg" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Impact Flower — Fleurs & résines CBD, Rennes",
    description:
      "Fleurs, pre-rolls, résines et accessoires CBD. Livraison offerte dès 70 €.",
    images: ["/images/hero/hero-desktop.jpg"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr" className={`${poppins.variable} ${display.variable} h-full scroll-smooth`}>
      <body className="flex min-h-full flex-col antialiased">
        {!COMMERCE_ENABLED && <div className="bg-foreground px-4 py-2 text-center text-xs text-white/80">Boutique de démonstration · Catalogue et visuels illustratifs · Aucun paiement réel</div>}
        <SiteChrome>{children}</SiteChrome>
      </body>
    </html>
  );
}
