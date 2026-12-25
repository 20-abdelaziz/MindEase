import type { Metadata, Viewport } from "next";
import { Baloo_Bhaijaan_2, El_Messiri, Instrument_Sans, Newsreader, Readex_Pro, Rubik, Tajawal } from "next/font/google";
import { cookies } from "next/headers";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";
import { MotionConfig } from "motion/react";
import { TimeZone } from "@/components/shell/controls";
import { LOOKS, THEMES, dirOf, type Look, type Theme } from "@/lib/locales";
import "./globals.css";

const newsreader = Newsreader({ subsets: ["latin"], variable: "--f-newsreader", display: "swap" });
const instrument = Instrument_Sans({ subsets: ["latin"], variable: "--f-instrument", display: "swap" });
const messiri = El_Messiri({ subsets: ["arabic", "latin"], variable: "--f-messiri", display: "swap", preload: false });
const tajawal = Tajawal({ subsets: ["arabic", "latin"], weight: ["400", "500", "700"], variable: "--f-tajawal", display: "swap", preload: false });
// The other two looks load their fonts only when someone picks them.
const readex = Readex_Pro({ subsets: ["arabic", "latin", "latin-ext"], variable: "--f-readex", display: "swap", preload: false });
const baloo = Baloo_Bhaijaan_2({ subsets: ["arabic", "latin", "latin-ext"], variable: "--f-baloo", display: "swap", preload: false });
const rubik = Rubik({ subsets: ["arabic", "latin", "latin-ext"], variable: "--f-rubik", display: "swap", preload: false });

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("meta");
  return { title: { default: t("title"), template: "%s · MindEase" }, description: t("description"), robots: { index: true } };
}
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: [{ media: "(prefers-color-scheme: light)", color: "#f6f4f8" }, { media: "(prefers-color-scheme: dark)", color: "#12132a" }] };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale();
  const jar = await cookies();
  const saved = jar.get("theme")?.value as Theme;
  const look = jar.get("look")?.value as Look;
  const t = await getTranslations("common");
  return (
    <html lang={locale} dir={dirOf(locale)} data-theme={THEMES.includes(saved) ? saved : "system"} data-look={LOOKS.includes(look) ? look : "premium"} className={`${readex.variable} ${baloo.variable} ${rubik.variable} ${newsreader.variable} ${instrument.variable} ${messiri.variable} ${tajawal.variable}`}>
      <body>
        <a href="#main" className="btn btn-primary fixed start-4 top-4 z-50 -translate-y-24 focus:translate-y-0">{t("skip")}</a>
        <NextIntlClientProvider><MotionConfig reducedMotion="user"><TimeZone />{children}</MotionConfig></NextIntlClientProvider>
      </body>
    </html>
  );
}
