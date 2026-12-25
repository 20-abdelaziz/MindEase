import { cookies, headers } from "next/headers";
import { getRequestConfig } from "next-intl/server";
import { LOCALES, isLocale, type Locale } from "@/lib/locales";

export default getRequestConfig(async () => {
  const jar = await cookies();
  const saved = jar.get("locale")?.value;
  let locale: Locale = "en";
  if (isLocale(saved)) locale = saved;
  else {
    const wanted = (await headers()).get("accept-language")?.toLowerCase().split(",").map((p) => p.trim().slice(0, 2)) ?? [];
    locale = LOCALES.find((l) => l === wanted.find((w) => isLocale(w))) ?? "en";
  }
  let timeZone = "UTC";
  try { timeZone = new Intl.DateTimeFormat("en", { timeZone: decodeURIComponent(jar.get("tz")?.value ?? "UTC") }).resolvedOptions().timeZone; } catch {}
  return { locale, timeZone, messages: (await import(`../../messages/${locale}.json`)).default, now: new Date() };
});
