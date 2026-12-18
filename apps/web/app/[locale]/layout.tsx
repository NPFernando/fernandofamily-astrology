import { ToolDock } from "@/components/layout/ToolDirectory";
import { TransferProvider } from "@/components/birth-chart/Transfer";
import type { Metadata } from "next";
import { Inter, Noto_Sans_Sinhala } from "next/font/google";
import { notFound } from "next/navigation";
import "../globals.css";
import { SUPPORTED_LOCALES, isLocale, getDictionary, type Locale } from "@/lib/i18n";
import { LocaleProvider } from "@/lib/locale-context";
import { ThemeProvider } from "@/lib/theme-context";
import { Nav } from "@/components/layout/Nav";
import { Footer } from "@/components/layout/Footer";
import { ServiceWorkerRegister } from "@/components/ServiceWorkerRegister";
import { PUBLIC_BASE_URL } from "@/lib/site-config";
import { DEFAULT_OG_IMAGE } from "@/lib/feature-assets";
import { LocalVaultProvider } from "@/components/LocalVaultProvider";
import { CommandPalette } from "@/components/layout/CommandPalette";
import { FeatureMasthead } from "@/components/layout/FeatureMasthead";

const bodyFont = Inter({ variable: "--font-body", subsets: ["latin"] });
const sinhalaFont = Noto_Sans_Sinhala({ variable: "--font-sinhala", subsets: ["sinhala"] });
// Sole source of truth for the initial dark/light class: a render-blocking
// inline script (no async/defer), so it always runs before the browser
// paints anything below it in <body>. This layout deliberately does NOT
// also read the ff_theme cookie server-side to set the class on <html> —
// removing that (2026-07-20) let every content-only route under this
// layout (about/methodology/privacy/disclaimer/licensing) go back to being
// statically prerendered instead of forced dynamic on every request, which
// is what a per-request cookies() read does to the whole subtree in the App
// Router. ThemeProvider's own client-side state (theme-context.tsx) is
// already independently localStorage-first, so this script is redundant
// with nothing else — it's the only thing that ever decided the class.
const themeInitScript = `(function(){try{var k='ff_theme';var m=document.cookie.match(/(?:^|; )ff_theme=(dark|light)(?:;|$)/);var c=m&&m[1];var s=localStorage.getItem(k);var t=s||c||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');document.documentElement.classList.toggle('dark',t==='dark');document.cookie=k+'='+t+'; path=/; max-age=31536000; SameSite=Lax';}catch(e){}})();`;

export function generateStaticParams() {
  return SUPPORTED_LOCALES.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale: rawLocale } = await params;
  const locale: Locale = isLocale(rawLocale) ? rawLocale : "si";
  const dict = getDictionary(locale);
  return {
    metadataBase: new URL(PUBLIC_BASE_URL),
    title: {
      default: dict.platform.name,
      template: `%s | ${dict.platform.name}`,
    },
    description: dict.platform.tagline,
    alternates: {
      canonical: `/${locale}`,
      languages: { en: "/en", si: "/si" },
    },
    icons: {
      icon: "/icons/app/icon-192.png",
      apple: "/icons/apple-touch-icon.png",
    },
    appleWebApp: {
      capable: true,
      title: dict.platform.name,
      statusBarStyle: "default",
    },
    openGraph: {
      siteName: dict.platform.name,
      type: "website",
      locale: locale === "si" ? "si_LK" : "en_US",
      images: [{ url: DEFAULT_OG_IMAGE, width: 1200, height: 630 }],
    },
    twitter: {
      card: "summary_large_image",
      images: [DEFAULT_OG_IMAGE],
    },
  };
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  if (!isLocale(rawLocale)) notFound();
  const locale: Locale = rawLocale;

  return (
    <html
      lang={locale}
      className={`${bodyFont.variable} ${sinhalaFont.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="flex min-h-full flex-col">
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        <ThemeProvider>
          <LocaleProvider locale={locale}>
            <LocalVaultProvider>
              <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[100] focus:rounded-lg focus:bg-background focus:p-4">
                {getDictionary(locale).personalDay.skip}
              </a>
              <Nav />
              <CommandPalette />
              <ServiceWorkerRegister />
              <FeatureMasthead />
              <TransferProvider>
                <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">{children}</main>
                <ToolDock />
              </TransferProvider>
              <Footer />
            </LocalVaultProvider>
          </LocaleProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
