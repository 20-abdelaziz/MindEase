import { getLocale, getTimeZone, getTranslations } from "next-intl/server";
import { Heading } from "@/components/shell/frames";
import { Icon } from "@/components/ui/icons";
import { helplines } from "@/lib/helplines";
export const generateMetadata = async () => ({ title: (await getTranslations("nav"))("help") });
export default async function Page() {
  const [t, locale, tz] = await Promise.all([getTranslations("help"), getLocale(), getTimeZone()]);
  return (
    <div className="mx-auto max-w-4xl"><Heading title={t("title")} text={t("text")} />
      <p className="h3 rounded-3xl bg-soft3 p-6">{t("danger")}</p>
      <ul className="mt-6 grid gap-3">{helplines(tz).map((h) => <li key={h.country} className="card flex flex-wrap items-center gap-x-6 gap-y-3"><div className="min-w-56 flex-1"><h2 className="h3">{h.names[locale]}</h2><a href={h.source} className="link small" target="_blank" rel="noreferrer">{t("site")}</a></div>
        <a href={`tel:${h.line.replace(/\s/g, "")}`} className="btn btn-primary"><Icon name="phone" size={20} />{t("talk")} <bdi dir="ltr">{h.line}</bdi></a><a href={`tel:${h.emergency}`} className="btn btn-line">{t("emergency")} <bdi dir="ltr">{h.emergency}</bdi></a></li>)}</ul>
      <p className="mt-6">{t("other")} <a className="link" href="https://findahelpline.com" target="_blank" rel="noreferrer"><bdi>findahelpline.com</bdi></a></p>
      <section className="mt-10"><h2 className="h2">{t("nowTitle")}</h2><ol className="mt-3 grid list-decimal gap-2 ps-6">{(t.raw("now") as string[]).map((s) => <li key={s}>{s}</li>)}</ol></section>
      <section className="mt-10"><h2 className="h2">{t("friendTitle")}</h2><p className="mt-2 max-w-prose">{t("friendText")}</p></section>
      <p className="small mt-10 text-muted">{t("check")}</p>
    </div>
  );
}
