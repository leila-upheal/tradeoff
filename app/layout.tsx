import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import Script from "next/script";

import { ANALYTICS_ENABLED, GOATCOUNTER_CODE } from "@/lib/analytics";

import "./globals.css";

// Upheal V5 type: Overused Grotesk (headings) and Manrope (body), both SIL OFL, self-hosted.
const grotesk = localFont({
  src: "./fonts/OverusedGrotesk-Medium.woff2",
  weight: "500",
  variable: "--font-display",
  display: "swap",
  fallback: ["Helvetica Neue", "Arial", "sans-serif"],
});

const manrope = localFont({
  src: "./fonts/Manrope-Variable.woff2",
  weight: "200 800",
  variable: "--font-sans",
  display: "swap",
  fallback: ["Segoe UI", "Helvetica Neue", "Arial", "sans-serif"],
});

const SITE_URL = "https://leila-upheal.github.io/tradeoff/";
const TITLE = "Tradeoff | Time, Money, and What Matters";
const DESCRIPTION =
  "A calm decision tool for weighing time, money, and friction, and seeing what reclaimed time could go toward instead.";

export const metadata: Metadata = {
  // Origin only: Next adds the /tradeoff base path to image URLs itself.
  metadataBase: new URL("https://leila-upheal.github.io"),
  title: TITLE,
  description: DESCRIPTION,
  applicationName: "Tradeoff",
  alternates: { canonical: SITE_URL },
  keywords: [
    "decision tool",
    "outsource or do it yourself",
    "opportunity cost",
    "deal search",
    "time vs money",
  ],
  openGraph: {
    type: "website",
    url: SITE_URL,
    siteName: "Tradeoff",
    title: "Tradeoff: decide whether the savings are worth your time",
    description: DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    title: "Tradeoff: decide whether the savings are worth your time",
    description: DESCRIPTION,
  },
};

export const viewport: Viewport = {
  themeColor: "#f7f3ff",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${grotesk.variable} ${manrope.variable}`}>
      <body className="bg-canvas font-sans text-ink antialiased">
        {children}
        {ANALYTICS_ENABLED ? (
          <>
            {/* Count the page path only. The query string holds the user's answers. */}
            <Script id="goatcounter-config" strategy="afterInteractive">
              {`window.goatcounter = Object.assign(window.goatcounter || {}, { path: function (p) { return p.split("?")[0]; } });`}
            </Script>
            <Script
              src="https://gc.zgo.at/count.js"
              data-goatcounter={`https://${GOATCOUNTER_CODE}.goatcounter.com/count`}
              strategy="afterInteractive"
            />
          </>
        ) : null}
      </body>
    </html>
  );
}
