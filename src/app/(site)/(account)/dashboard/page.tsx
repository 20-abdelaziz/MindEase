import Link from "next/link";
import { getLocale, getTimeZone, getTranslations } from "next-intl/server";
import { MoodChart } from "@/components/charts/mood-chart";
import { Companion } from "@/components/companion";
import { Start } from "@/components/session/start";
import { Plan } from "@/components/week/plan";
import { QuickMood, Reminder } from "@/components/shell/quick-mood";
import { Icon, type IconName } from "@/components/ui/icons";
import { Scene } from "@/components/ui/scene";
import { requireUser } from "@/lib/auth";
import { companions } from "@/lib/catalog";
import { FULL, clockIn, hourIn, showDate } from "@/lib/dates";
import { byDay, dayOf, trend } from "@/lib/insights";
import { listJournal, listMoods } from "@/lib/journey";
import { clockOf, planOf } from "@/lib/weekly";
import type { CharacterId } from "@/lib/locales";
export const generateMetadata = async () => ({ title: (await getTranslations("nav"))("overview") });

type Tip = [key: "breathe" | "talk" | "low" | "sleep" | "journal" | "stress" | "people", href: string, icon: IconName];
export default async function Dashboard() {
  const user = await requireUser();
  const [t, locale, tz] = await Promise.all([getTranslations("dashboard"), getLocale(), getTimeZone()]);
  const [cast, moods, journal] = [await companions(locale), await listMoods(user, 30), await listJournal(user)];
  const me = cast.find((c) => c.id === (user.preferences.characterId as CharacterId))!;
  const clock = await clockOf(user);
  const plan = await planOf(user, clock.current);
  const hour = hourIn(tz);
  const today = moods.filter((m) => dayOf(m.at, tz) === dayOf(new Date(), tz));
  const last = moods.at(-1);
  const days = byDay(moods, tz);
  // Plain rules, explained in the text itself. Nothing here is a clinical judgement.
  const tips: Tip[] = [
    ...(last && last.score <= 2 ? ([["talk", "/session", "chat"], ["low", "/library/depression", "book"]] as Tip[]) : []),
    ...(hour >= 20 || hour < 5 ? ([["sleep", "/library/sleep", "moon"]] as Tip[]) : []),
    ...(moods.slice(-5).filter((m) => m.factors.includes("work") || m.factors.includes("study")).length >= 2 ? ([["stress", "/library/stress", "book"]] as Tip[]) : []),
    ["breathe", "/relax", "leaf"], ...(!journal[0] || Date.now() - Date.parse(journal[0].at) > 3 * 86_400_000 ? ([["journal", "/journal", "pen"]] as Tip[]) : []), ["people", "/library/loneliness", "help"],
  ];
  const quotes = t.raw("quotes") as string[];
  const reminder = user.preferences.reminderTime;
  return (
    <>
      {reminder && !today.length && clockIn(tz) >= reminder && <Reminder time={reminder} />}
      <header className="mb-7"><p className="label text-muted">{showDate(new Date(), locale, tz, FULL)}</p><h1 className="h1 mt-1">{t(hour < 5 ? "night" : hour < 12 ? "morning" : hour < 18 ? "afternoon" : "evening", { name: user.displayName })}</h1></header>
      {clock.current > 0 && !plan && <section className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-(--radius-card) bg-soft p-6"><div className="max-w-xl"><h2 className="h2">{t("weekReady")}</h2><p className="mt-1">{t("weekReadyText")}</p></div><Link href="/week" className="btn btn-primary">{t("openWeek")}</Link></section>}
      <div className="grid gap-6 lg:grid-cols-[7fr_5fr]">
        <section className="card flex flex-col"><div className="mb-4 flex items-baseline justify-between gap-4"><h2 className="h2">{t("curve")}</h2><Link href="/mood" className="link label">{t("allMoods")}</Link></div>
          {days.length > 1 ? <><MoodChart days={days} /><p className="mt-3 text-muted">{t(`trend.${trend(days)}`)}</p></> : <p className="my-auto py-10 text-center text-muted">{t("noCurve")}</p>}</section>
        <Scene companion={me.id} className="flex min-h-80 flex-col rounded-[20px]"><Companion id={me.id} greet className="absolute bottom-0 end-1 h-[62%]" label={me.name} /><div className="relative max-w-[58%] p-6"><h2 className="h2">{t("begin", { name: me.name })}</h2><Start who={me.id} ready className="btn btn-primary mt-4">{t("beginButton")}</Start></div></Scene>
        <section className="card lg:col-span-2"><h2 className="h2 mb-4">{t("how")}</h2><QuickMood today={today.at(-1)?.score ?? null} /></section>
        {plan && <section className="card lg:col-span-2"><div className="flex items-baseline justify-between gap-4"><h2 className="h2">{t("plan")}</h2><Link href="/week" className="link label">{t("openWeek")}</Link></div><Plan plan={plan} today={clock.today} /></section>}
        <section className="card"><h2 className="h2 mb-2">{t("ideas")}</h2><ul className="divide-y divide-line">{tips.slice(0, 3).map(([k, href, icon]) => <li key={k}><Link href={href} className="group flex items-center gap-4 py-3.5"><span className="grid size-11 shrink-0 place-items-center rounded-xl bg-soft"><Icon name={icon} /></span><span className="flex-1"><span className="h3 block group-hover:underline">{t(`tips.${k}.t`)}</span><span className="small block text-muted">{t(`tips.${k}.d`)}</span></span><Icon name="next" size={18} /></Link></li>)}</ul></section>
        <section className="flex flex-col justify-center rounded-[20px] bg-soft p-7"><p className="quote">{quotes[Math.floor(Date.now() / 86_400_000) % quotes.length]}</p><p className="small mt-3 text-muted">{t("quoteBy")}</p></section>
      </div>
    </>
  );
}
