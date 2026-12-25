import { getLocale, getTranslations } from "next-intl/server";
import { POLICY_VERSION } from "@/lib/consent";
import { showDate } from "@/lib/dates";
export async function Legal({ kind }: { kind: "privacy" | "terms" }) {
  const [t, c, locale] = await Promise.all([getTranslations(kind), getTranslations("common"), getLocale()]);
  return (
    <article className="mx-auto max-w-3xl px-4 py-8 sm:px-8">
      <h1 className="h1">{t("title")}</h1><p className="small mt-2 text-muted">{c("updated", { date: showDate(POLICY_VERSION, locale, "UTC") })}</p><p className="mt-6 text-lg">{t("lead")}</p>
      {(t.raw("sections") as { h: string; b: string }[]).map((s) => <section key={s.h} className="mt-8"><h2 className="h2">{s.h}</h2><p className="mt-2 whitespace-pre-line">{s.b}</p></section>)}
    </article>
  );
}
