import Link from "next/link";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { cache } from "react";
import { Icon } from "@/components/ui/icons";
import { showDate } from "@/lib/dates";
import { db } from "@/lib/db";
const load = cache((topicSlug: string, locale: string) => db.libraryArticle.findUnique({ where: { topicSlug_locale: { topicSlug, locale } }, include: { topic: true } }));
type Params = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Params) { return { title: (await load((await params).slug, await getLocale()))?.title }; }
type Source = { name: string; url: string | null; licence: string; licenceUrl: string | null; retrieved: string };
type Official = { url: string; blocks: { kind: "heading" | "text" | "item"; text: string }[] };
export default async function Page({ params }: Params) {
  const [t, locale] = await Promise.all([getTranslations("library"), getLocale()]);
  const a = await load((await params).slug, locale);
  if (!a) notFound();
  const body = a.body as { signs: string[]; coping: string[]; help: string[] };
  const official = a.reference as Official | null;
  const sources = a.topic.sources as Source[];
  return (
    <article className="mx-auto max-w-3xl">
      <Link href="/library" className="label inline-flex min-h-11 items-center gap-2 text-muted hover:text-ink"><Icon name="back" size={20} />{t("back")}</Link>
      <h1 className="h1 mt-3">{a.title}</h1><p className="mt-3 text-lg text-muted">{a.summary}</p>
      <p className="label mt-5 rounded-2xl bg-soft px-5 py-3">{t("notMedical")}</p>
      <h2 className="h2 mt-10">{t("signs")}</h2><ul className="mt-3 grid list-disc gap-2 ps-6 marker:text-accent">{body.signs.map((s) => <li key={s}>{s}</li>)}</ul>
      <h2 className="h2 mt-10">{t("coping")}</h2><ul className="mt-3 grid gap-3">{body.coping.map((s) => <li key={s} className="flex gap-3 rounded-2xl bg-surface p-4"><Icon name="check" className="mt-0.5 text-accent" />{s}</li>)}</ul>
      <div className="mt-6 flex flex-wrap gap-3"><Link href="/relax" className="btn btn-soft"><Icon name="leaf" size={20} />{t("tryRelax")}</Link><Link href="/session" className="btn btn-soft"><Icon name="chat" size={20} />{t("tryTalk")}</Link></div>
      <section className="mt-10 rounded-3xl bg-soft4 p-6 sm:p-8"><h2 className="h2">{t("help")}</h2><ul className="mt-3 grid list-disc gap-2 ps-6">{body.help.map((s) => <li key={s}>{s}</li>)}</ul><Link href="/help" className="btn btn-primary mt-5">{t("crisisLink")}</Link></section>
      {official && <details className="mt-10 rounded-3xl bg-surface p-6 sm:p-8"><summary className="h3">{t("official")}</summary><div className="mt-4 grid gap-3">{official.blocks.map((b, i) => b.kind === "heading" ? <h3 key={i} className="h3 mt-3">{b.text}</h3> : b.kind === "item" ? <p key={i} className="border-s-2 border-line ps-4">{b.text}</p> : <p key={i}>{b.text}</p>)}</div></details>}
      <footer className="small mt-10 border-t border-line pt-5 text-muted"><h2 className="h3 text-ink">{t("sources")}</h2><ul className="mt-2 grid gap-2">{sources.map((s) => <li key={s.name + s.url}>{s.url ? <a className="link" href={s.url} rel="noreferrer" target="_blank"><bdi>{s.name}</bdi></a> : <bdi>{s.name}</bdi>} {s.licenceUrl ? <a className="link" href={s.licenceUrl} rel="noreferrer" target="_blank"><bdi>{s.licence}</bdi></a> : <bdi>{s.licence}.</bdi>} {t("retrieved", { date: showDate(s.retrieved, locale, "UTC") })}</li>)}</ul><p className="mt-3">{t("adapted")}</p></footer>
    </article>
  );
}
