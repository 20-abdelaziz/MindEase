"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { call, useAction } from "@/lib/client";
import { MAX_STEPS, type PlanBody, type Reason, type Step } from "@/lib/week";
import { ErrorNote } from "../ui/bits";
import { Icon } from "../ui/icons";

const WHERE: Partial<Record<Step, string>> = { breathe: "/relax", ground: "/relax", journal: "/journal", sleep: "/library/sleep", people: "/library/loneliness", pause: "/library/stress" };
/** The steps someone chose, with one tick per day. */
export function Plan({ plan, today }: { plan: PlanBody; today: string }) {
  const t = useTranslations("week");
  const [now, setNow] = useState(plan);
  const { busy, error, run } = useAction();
  useEffect(() => setNow(plan), [plan]);
  return <><ul className="divide-y divide-line">{now.choices.map((s) => {
    const days = now.done[s] ?? [];
    const on = days.includes(today);
    return <li key={s} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3.5"><div className="min-w-44 flex-1"><h3 className="h3">{t(`steps.${s}.t`)}</h3><p className="small text-muted">{t(`steps.${s}.d`)} {WHERE[s] && <Link href={WHERE[s]} className="link">{t("open")}<span className="sr-only"> {t(`steps.${s}.t`)}</span></Link>}</p>{days.length > 0 && <p className="small mt-0.5 font-medium">{t("tally", { n: days.length })}</p>}</div>
      <button type="button" aria-pressed={on} disabled={busy} onClick={() => run(async () => { const r = await call<{ plan: PlanBody }>("/week", "PATCH", { step: s, done: !on }); setNow(r.plan); })} className="choice label inline-flex min-h-11 items-center gap-2 px-4"><Icon name={on ? "check" : "leaf"} size={18} />{t(on ? "doneToday" : "today")}<span className="sr-only">: {t(`steps.${s}.t`)}</span></button></li>;
  })}</ul><ErrorNote text={error} /></>;
}
/** Suggestions for the week in progress. Nothing is chosen for the person. */
export function Pick({ ideas, plan, today }: { ideas: { step: Step; reason: Reason }[]; plan: PlanBody | null; today: string }) {
  const t = useTranslations("week");
  const router = useRouter();
  const [chosen, setChosen] = useState<Step[]>(plan?.choices ?? []);
  const [editing, setEditing] = useState(!plan);
  const [saved, setSaved] = useState(false);
  const { busy, error, run } = useAction();
  if (!editing && plan) return <section className="card"><h2 className="h2">{t("planTitle")}</h2><p role="status" className="label text-muted">{saved && t("picked")}</p><Plan plan={plan} today={today} /><button className="btn btn-soft mt-3" onClick={() => { setSaved(false); setEditing(true); }}>{t("change")}</button></section>;
  const list = [...ideas, ...(plan?.choices ?? []).filter((c) => !ideas.some((i) => i.step === c)).map((step) => ({ step, reason: "usual" as const }))];
  const full = chosen.length >= MAX_STEPS;
  return (
    <form className="card" onSubmit={(e) => { e.preventDefault(); void run(async () => { await call("/week", "POST", { choices: chosen }); setSaved(true); setEditing(false); router.refresh(); }); }}>
      <fieldset><legend className="h2">{t("pickTitle")}</legend><p className="mt-1 text-muted">{t("pickText")}</p>
        <div className="mt-5 grid gap-3 sm:grid-cols-2">{list.map(({ step, reason }) => { const on = chosen.includes(step); return <label key={step} className={`choice flex gap-3 p-4 ${full && !on ? "opacity-60" : ""}`}><input type="checkbox" className="mt-1 size-5 shrink-0 accent-accent" checked={on} disabled={full && !on} onChange={() => setChosen(on ? chosen.filter((x) => x !== step) : [...chosen, step])} /><span><span className="h3 block">{t(`steps.${step}.t`)}</span><span className="block">{t(`steps.${step}.d`)}</span><span className="small mt-1 block text-muted">{t(`reasons.${reason}`)}</span></span></label>; })}</div></fieldset>
      <p role="status" className="small mt-3 min-h-5 text-muted">{full && t("full")}</p><ErrorNote text={error} /><button className="btn btn-primary mt-2" disabled={busy || !chosen.length}>{t("pick")}</button>
    </form>
  );
}
