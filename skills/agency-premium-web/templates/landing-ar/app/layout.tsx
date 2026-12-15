import type { Metadata, Viewport } from "next";
import Script from "next/script";
import "@fontsource/cairo/arabic-400.css";
import "@fontsource/cairo/arabic-800.css";
import "@fontsource/cairo/latin-400.css";
import "@fontsource/cairo/latin-800.css";
import "@fontsource/el-messiri/arabic-700.css";
import "@fontsource/el-messiri/latin-700.css";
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
export const viewport: Viewport = { themeColor: "#0b2a25" };

const gtm = process.env.NEXT_PUBLIC_GTM_ID;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <body>
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:z-50 focus:bg-white focus:p-4">تخطَّ إلى المحتوى</a>
        {children}
        {gtm && <Script id="gtm" strategy="afterInteractive">{`(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s);j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer',${JSON.stringify(gtm)});`}</Script>}
      </body>
    </html>
  );
}
