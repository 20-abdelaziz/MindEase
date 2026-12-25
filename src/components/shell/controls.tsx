"use client";
import { useRouter } from "next/navigation";
import { useLocale, useTimeZone, useTranslations } from "next-intl";
import { useEffect } from "react";
import { call } from "@/lib/client";
import { LOCALES, LOCALE_NAMES, type Theme } from "@/lib/locales";
import { Icon } from "../ui/icons";

/** Dates and "today" follow the person's own clock. */
export function TimeZone() {
  const router = useRouter();
  const known = useTimeZone();
  useEffect(() => {
    const here = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (!here || here === known || document.cookie.includes(`tz=${encodeURIComponent(here)}`)) return;
    document.cookie = `tz=${encodeURIComponent(here)}; path=/; max-age=31536000; samesite=lax`;
    router.refresh();
  }, [known, router]);
  return null;
}

export function LanguageButtons() {
  const t = useTranslations("common");
  const locale = useLocale();
  const router = useRouter();
  return <div className="seg" role="group" aria-label={t("language")} style={{ "--n": 2 } as React.CSSProperties}><p className="label mb-1.5">{t("language")}</p><div>{LOCALES.map((l) => <button type="button" key={l} lang={l} aria-pressed={l === locale} onClick={async () => { await call("/display", "POST", { locale: l }).catch(() => {}); router.refresh(); }}>{LOCALE_NAMES[l]}</button>)}</div></div>;
}
export function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  void call("/display", "POST", { theme }).catch(() => {});
}
export function SignOut({ className }: { className?: string }) {
  const t = useTranslations("nav");
  return <button className={className} onClick={async () => { await call("/auth/logout", "POST").catch(() => {}); location.assign("/"); }}><Icon name="out" size={20} />{t("signOut")}</button>;
}
