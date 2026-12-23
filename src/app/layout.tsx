import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans, IBM_Plex_Mono } from "next/font/google";
import { ClientOverlays } from "@/components/ClientOverlays";
import { NavBar } from "@/components/nav/NavBar";
import { getVipConfig } from "@/lib/vip/config";
import { SiteFooter } from "@/components/nav/SiteFooter";
import "./globals.css";

const sans = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-sans",
  display: "swap",
});
const mono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || "https://bluelayersystems.com"
  ),
  title: {
    default: "BLS",
    template: "%s | BLS",
  },
  description:
    "Mihai Ferencz, infrastructure and platform engineer in Carlisle, UK. Azure, identity, networking and Kubernetes, with written case studies from production work.",
  applicationName: "BLS",
  openGraph: {
    siteName: "BLS",
    title: "BLS",
    type: "website",
  },
  twitter: {
    card: "summary",
    title: "BLS",
  },
};

export const viewport: Viewport = {
  themeColor: "#0e1622",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable}`}>
      <body className="font-sans bg-base text-text">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-surface-2 focus:px-4 focus:py-2 focus:text-sm"
        >
          Skip to content
        </a>
        <NavBar members={getVipConfig().enabled} />
        <main id="main" className="relative z-10">{children}</main>
        <SiteFooter />
        <ClientOverlays />
      </body>
    </html>
  );
}
