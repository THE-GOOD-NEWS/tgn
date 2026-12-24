import { NextIntlClientProvider, hasLocale } from "next-intl";
import { getMessages } from "next-intl/server";
import "./globals.css";
import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { routing } from "@/i18n/routing";
import { notFound } from "next/navigation";
import { ThemeScript } from "@/components/theme-script";
import { ServiceWorkerRegistrar } from "@/components/pwa/ServiceWorkerRegistrar";
import { headers } from "next/headers";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "The Good News",
  applicationName: "The Good News",
  description:
    "Discover stories that matter, insights that inspire. Join our community of readers sharing positive stories.",
  keywords:
    "news, article, articles, community, subscription, exclusive content",
  authors: [{ name: "THE GOOD NEWS Team" }],
  robots: "index, follow",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "The Good News",
  },
  icons: {
    icon: [
      { url: "/icons/icon-192x192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512x512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      {
        url: "/icons/apple-touch-icon-180x180.png",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  },
  openGraph: {
    title: "THE GOOD NEWS",
    description: "Discover stories that matter, insights that inspire",
    type: "website",
    locale: "en_US",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#F6EDDD",
};

const STANDALONE_BOOT_SCRIPT = `
(function() {
  try {
    var isStandalone = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;
    if (!isStandalone) return;
    document.documentElement.style.backgroundColor = '#F6EDDD';
    var params = new URLSearchParams(window.location.search);
    if (params.get('web') === '1') {
      sessionStorage.setItem('tgn_allow_web', '1');
      return;
    }
    if (sessionStorage.getItem('tgn_allow_web') === '1') return;
    var p = window.location.pathname;
    if (p === '/' || p === '/en' || p === '/en/' || p === '/ar' || p === '/ar/') {
      var locale = p.indexOf('/ar') === 0 ? 'ar' : 'en';
      window.location.replace('/' + locale + '/app');
    }
  } catch (e) {}
})();
`;

// export function generateStaticParams() {
//   return routing.locales.map((locale) => ({ locale }));
// }

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Extract locale from middleware header
  const headersList = await headers();
  const locale = headersList.get("x-locale") || "en";
  const isRTL = locale === "ar";
  const fontClass = locale === "ar" ? "font-arabic" : "font-english";

  return (
    <html lang={locale} dir={isRTL ? "rtl" : "ltr"} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: STANDALONE_BOOT_SCRIPT }} />
        <ThemeScript />
      </head>
      <body className={fontClass} suppressHydrationWarning>
        <ServiceWorkerRegistrar />
        {children}
      </body>
    </html>
  );
}
