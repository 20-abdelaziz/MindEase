"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLocale, useTimeZone, useTranslations } from "next-intl";
import { useState } from "react";
import { call, useAction } from "@/lib/client";
import { STAMP, showDate } from "@/lib/dates";
import { FACTORS } from "@/lib/insights";
import type { MoodEntry } from "@/lib/journey";
import { MoodChart } from "../charts/mood-chart";
import { ErrorNote, MoodPicker } from "../ui/bits";
import { Face, Icon } from "../ui/icons";
export function MoodPage({ span, curve, trend, lifts, entries }: { span: number; curve: { day: string; score: number }[]; trend: "up" | "down" | "steady" | "new"; lifts: { factor: string; change: number }[]; entries: MoodEntry[] }) {
  const t = useTranslations("mood");
  const d = useTranslations("dashboard");
  const locale = useLocale();
  const tz = useTimeZone() ?? "UTC";
  const router = useRouter();
  const [score, setScore] = useState<number | null>(null);
  const [factors, setFactors] = useState<string[]>([]);
  const [note, setNote] = useState("");
  const [saved, setSaved] = useState(false);
  const { busy, error, run } = useAction();
  const top = Math.max(1, ...lifts.map((l) => l.change));
  return (
    <>
      <h1 className="h1 mb-7">{t("title")}</h1>
      <div className="grid items-start gap-6 lg:grid-cols-[7fr_5fr]">
        <form className="card grid gap-5" onSubmit={(e) => { e.preventDefault(); if (score) void run(async () => { await call("/moods", "POST", { score, factors, note }); setScore(null); setFactors([]); setNote(""); setSaved(true); router.refresh(); }); }}>
          <h2 className="h2">{t("now")}</h2><MoodPicker value={score} onChange={(v) => { setScore(v); setSaved(false); }} />
          <fieldset><legend className="label mb-2">{t("factorsAsk")}</legend><div className="flex flex-wrap gap-2">{FACTORS.map((f) => <button type="button" key={f} aria-pressed={factors.includes(f)} onClick={() => setFactors(factors.includes(f) ? factors.filter((x) => x !== f) : [...factors, f])} className="choice label min-h-11 rounded-full px-4">{t(`factors.${f}`)}</button>)}</div></fieldset>
          <label className="label">{t("note")}<textarea className="input mt-1.5" rows={3} maxLength={2000} value={note} onChange={(e) => setNote(e.target.value)} /></label>
          <ErrorNote text={error} /><div className="flex flex-wrap items-center gap-4"><button className="btn btn-primary" disabled={!score || busy}>{t("save")}</button><p role="status" className="label text-muted">{saved && t("saved")}</p></div>
        </form>
        <section className="card"><h2 className="h2">{t("lifts")}</h2><p className="small mb-4 text-muted">{t("liftsHint")}</p>
          {lifts.length ? <ul className="grid gap-4">{lifts.map((l) => <li key={l.factor}><div className="label mb-1.5 flex justify-between"><span>{t(`factors.${l.factor as "walk"}`)}</span><bdi dir="ltr" className="tabular-nums">+{l.change}</bdi></div><div className="h-2 rounded-full bg-soft"><div className="h-full rounded-full bg-accent" style={{ width: `${(l.change / top) * 100}%` }} /></div></li>)}</ul> : <p className="text-muted">{t("liftsNone")}</p>}</section>
        <section className="card lg:col-span-2"><div className="mb-4 flex flex-wrap items-center justify-between gap-3"><h2 className="h2">{t("curve")}</h2><nav aria-label={t("period")} className="flex gap-1 rounded-2xl bg-soft p-1">{[7, 30, 90].map((n) => <Link key={n} scroll={false} href={`/mood?days=${n}`} aria-current={n === span ? "true" : undefined} className={`label rounded-xl px-4 py-2 ${n === span ? "bg-surface font-semibold" : ""}`}>{t("days", { n })}</Link>)}</nav></div>
          {curve.length > 1 ? <><MoodChart days={curve} height={280} table /><p className="mt-2 text-muted">{d(`trend.${trend}`)}</p></> : <p className="py-10 text-center text-muted">{d("noCurve")}</p>}</section>
        {entries.length > 0 && <section className="card lg:col-span-2"><h2 className="h2 mb-2">{t("entries")}</h2><ul className="divide-y divide-line">{entries.map((m) => <li key={m.id} className="flex items-start gap-4 py-3"><Face score={m.score} size={36} /><div className="min-w-0 flex-1"><p className="label">{t(`scale.s${m.score}` as "scale.s1")} <span className="text-muted">{showDate(m.at, locale, tz, STAMP)}</span></p>{m.factors.length > 0 && <p className="small text-muted">{new Intl.ListFormat(locale).format(m.factors.map((f) => t(`factors.${f as "walk"}`)))}</p>}{m.note && <p className="mt-1 whitespace-pre-line">{m.note}</p>}</div><button className="icon-btn" aria-label={t("delete")} title={t("delete")} onClick={() => run(async () => { await call(`/moods/${m.id}`, "DELETE"); router.refresh(); })}><Icon name="trash" size={20} /></button></li>)}</ul></section>}
      </div>
    </>
  );
}
