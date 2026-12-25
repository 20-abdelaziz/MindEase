import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { Companion } from "@/components/companion";
import { People } from "@/components/companion/people";
import { Icon } from "@/components/ui/icons";
import { Hills } from "@/components/ui/scene";
import { companions } from "@/lib/catalog";
type Pair = { t: string; d: string; h: string };
export default async function Home() {
  const [t, n, cast] = [await getTranslations("home"), await getTranslations("nav"), await companions(await getLocale())];
  return (
    <>
      <section className="hero"><div className="scene"><Hills />
        <div><h1 className="display mx-auto max-w-4xl">{t("title")}</h1><p className="lead">{t("lead")}</p><div className="btns"><Link href="/companions" className="btn btn-primary">{n("start")}</Link><a href="#how" className="btn bg-surface hover:bg-soft">{t("see")}</a></div></div>
        <div className="cast">{cast.map((c) => <Link key={c.id} href={`/companions/${c.id}`} style={{ "--who": `var(--${c.id})` } as React.CSSProperties}><Companion id={c.id} greet /><b>{c.short}</b><span>{c.role}</span></Link>)}</div>
      </div></section>
      <section id="how" className="sec wrap scroll-mt-14"><h2 className="h1">{t("howTitle")}</h2><ol className="steps">{(t.raw("how") as Pair[]).map((s) => <li key={s.t}><h3 className="h2">{s.t}</h3><p className="mt-1 text-muted">{s.d}</p></li>)}</ol></section>
      <section className="wrap"><h2 className="h1">{t("peopleTitle")}</h2><p className="lead mb-9 mt-2">{t("peopleText")}</p><People cast={cast} /></section>
      <section className="sec wrap two"><div><h2 className="h1">{t("toolsTitle")}</h2><p className="lead mt-3">{t("toolsText")}</p></div><dl className="rows">{(t.raw("tools") as Pair[]).map((s) => <div key={s.t} className="grid gap-x-4 gap-y-1 sm:grid-cols-[1fr_1.5fr]"><dt className="h3"><Link href={s.h} className="hover:underline">{s.t}</Link></dt><dd className="text-muted">{s.d}</dd></div>)}</dl></section>
      <section className="sec bg-soft"><div className="wrap half items-center"><div><h2 className="h1">{t("trustTitle")}</h2><p className="mt-3 max-w-prose">{t("trustText")}</p><Link href="/privacy" className="mt-4 inline-block font-semibold underline underline-offset-4">{t("trustLink")}</Link></div><ul className="grid gap-4">{(t.raw("trust") as string[]).map((s) => <li key={s} className="flex gap-3"><Icon name="check" className="mt-0.5" />{s}</li>)}</ul></div></section>
      <section className="sec wrap two faq"><h2 className="h1">{t("faqTitle")}</h2><div>{(t.raw("faq") as { q: string; a: string }[]).map((f) => <details key={f.q}><summary>{f.q}</summary><p className="max-w-prose pb-5 text-muted">{f.a}</p></details>)}</div></section>
      <section className="wrap pb-10 text-center"><h2 className="h1">{t("lastTitle")}</h2><p className="lead mx-auto mb-7 mt-3">{t("lastText")}</p><Link href="/companions" className="btn btn-primary">{t("choose")}</Link></section>
    </>
  );
}
