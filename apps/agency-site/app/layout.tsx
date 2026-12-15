import type { Metadata, Viewport } from "next";
// Self-hosted fonts (no request to Google servers: DSGVO, LG München 2022).
import "@fontsource/inter/latin-400.css";
import "@fontsource/inter/latin-700.css";
import "@fontsource/inter/latin-800.css";
import "@fontsource/instrument-serif/latin-400.css";
import "./globals.css";
import { site } from "@/content/site";

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: site.title,
  description: site.description,
  alternates: { canonical: "/" },
  openGraph: { title: site.title, description: site.description, locale: site.locale, type: "website", siteName: site.name },
  twitter: { card: "summary_large_image" },
};
export const viewport: Viewport = { themeColor: "#0f1b2d" };

// No tracking script by default. In Germany analytics/pixels need prior consent (TDDDG §25):
// add a consent banner (CMP) first, then load GTM only after the visitor agrees.

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="de" dir="ltr">
      <body>
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:z-50 focus:bg-white focus:p-4">Zum Inhalt springen</a>
        {children}
      </body>
    </html>
  );
}
