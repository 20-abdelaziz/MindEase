import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { MoodChart } from "@/components/charts/mood-chart";
import { Heading } from "@/components/shell/frames";
import { Icon } from "@/components/ui/icons";
import { Pick, Plan } from "@/components/week/plan";
import { requireUser } from "@/lib/auth";
import { showDate } from "@/lib/dates";
import { INTL } from "@/lib/locales";
import { isHeavy, shiftDay, suggest } from "@/lib/week";
import { clockOf, weekFor } from "@/lib/weekly";
export const generateMetadata = async () => ({ title: (await getTranslations("nav"))("week") });
export default async function Page({ searchParams }: { searchParams: Promise<{ w?: string }> }) {
  const user = await requireUser();
  const [t, m, locale, { w }] = [await getTranslations("week"), await getTranslations("mood"), await getLocale(), await searchParams];
  const { current } = await clockOf(user);
  // Without a choice, open the newest finished week; in the first week, the one so far.
  const { clock, week, report: r, plan, nextPlan } = await weekFor(user, w === undefined ? Math.max(0, current - 1) : Number(w));
  const day = (d: string, options: Intl.DateTimeFormatOptions = { day: "numeric", month: "long" }) => showDate(`${d}T12:00:00Z`, locale, "UTC", options);
  const number = (n: number) => new Intl.NumberFormat(INTL[locale], { maximumFractionDigits: 1 }).format(n);
  const live = week === clock.current;
  const nextDay = day(shiftDay(clock.first, (clock.current + 1) * 7), { weekday: "long", day: "numeric", month: "long" });
  const stats: [string, string][] = [[t("noted"), t("days", { n: number(r.noted) })], [t("sessions"), number(r.sessions)], [t("exercises"), number(r.exercises)], [t("pages"), number(r.pages)]];
  return (
    <>
      <Heading title={t("title")} text={`${t(live ? "now" : "of")}: ${t("range", { from: day(r.from), to: day(r.to) })}`}>
        <nav aria-label={t("title")} className="flex gap-2">{week > 0 && <Link href={`/week?w=${week - 1}`} className="btn btn-soft btn-sm"><Icon name="back" size={18} />{t("earlier")}</Link>}{!live && <Link href={`/week?w=${week + 1}`} className="btn btn-soft btn-sm">{t("later")}<Icon name="next" size={18} /></Link>}</nav></Heading>
      <div className="grid gap-6">
        {isHeavy(r) && <section className="rounded-(--radius-card) bg-soft3 p-6"><h2 className="h2">{t("heavyTitle")}</h2><p className="mb-4 mt-2 max-w-prose">{t("heavyText")}</p><Link href="/help" className="btn btn-primary">{t("heavyLink")}</Link></section>}
        <section className="card grid gap-6 md:grid-cols-[1fr_1.4fr]">
          <div><h2 className="label text-muted">{t("average")}</h2>{r.average === null ? <p className="h2 mt-1">{t("none")}</p> : <><p className="h1 mt-1">{m(`scale.s${Math.round(r.average)}` as "scale.s1")}</p><p>{t("steps5", { n: number(r.average) })}</p>{r.change !== null && <p className="mt-2 text-muted">{r.change === 0 ? t("same") : t(r.change > 0 ? "up" : "down", { n: number(Math.abs(r.change)) })}</p>}</>}</div>
          <dl className="grid grid-cols-2 gap-x-6 gap-y-4">{stats.map(([k, v]) => <div key={k}><dt className="label text-muted">{k}</dt><dd className="h2">{v}</dd></div>)}</dl>
        </section>
        <section className="card"><h2 className="h2 mb-3">{t("curve")}</h2>{r.noted ? <><MoodChart days={r.curve} table />{r.best && r.hardest && <p className="mt-3">{t("best", { day: day(r.best.day, { weekday: "long" }) })}. {t("hardest", { day: day(r.hardest.day, { weekday: "long" }) })}.</p>}{r.shift !== null && r.shift !== 0 && <p className="mt-2">{t(r.shift > 0 ? "shift" : "shiftDown", { n: number(Math.abs(r.shift)) })}</p>}</> : <><p>{t(live ? "empty" : "emptyPast")}</p>{live && <Link href="/mood" className="btn btn-primary mt-4">{t("note")}</Link>}</>}</section>
        {r.factors.length > 0 && <section className="card grid gap-6 sm:grid-cols-2"><div><h2 className="h2 mb-2">{t("factors")}</h2><ul className="grid gap-2">{r.factors.map((f) => <li key={f.factor} className="flex justify-between gap-4"><span>{m(`factors.${f.factor as "walk"}`)}</span><span className="text-muted">{t("times", { n: f.count })}</span></li>)}</ul></div>{r.lifts.length > 0 && <div><h2 className="h2 mb-2">{t("lifts")}</h2><ul className="flex flex-wrap gap-2">{r.lifts.map((l) => <li key={l.factor} className="label rounded-full bg-soft px-4 py-2">{m(`factors.${l.factor as "walk"}`)}</li>)}</ul></div>}</section>}
        {plan && !live && <section className="card"><h2 className="h2 mb-2">{t("went")}</h2><ul className="grid gap-2">{plan.choices.map((s) => <li key={s} className="flex justify-between gap-4"><span>{t(`steps.${s}.t`)}</span><span className="text-muted">{t("wentDays", { n: plan.done[s]?.length ?? 0 })}</span></li>)}</ul></section>}
        {week === clock.current - 1 && <Pick ideas={suggest(r)} plan={nextPlan} today={clock.today} />}
        {live && plan && <section className="card"><h2 className="h2">{t("planTitle")}</h2><Plan plan={plan} today={clock.today} /></section>}
        {live && !plan && clock.current > 0 && <Link href={`/week?w=${week - 1}`} className="btn btn-soft w-fit">{t("pickTitle")}</Link>}
        <p className="text-muted">{t(clock.current === 0 ? "notYet" : "next", { date: nextDay })}</p>
        <p className="small max-w-prose text-muted">{t("about")}</p>
      </div>
    </>
  );
}
