"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLocale, useTimeZone, useTranslations } from "next-intl";
import { useState } from "react";
import { call, useAction } from "@/lib/client";
import { STAMP, showDate } from "@/lib/dates";
import type { HistoryRow, MoodPair } from "@/lib/journey";
import { Avatar } from "../companion";
import { Dialog, ErrorNote } from "../ui/bits";
import { Icon } from "../ui/icons";

/** From how someone arrived to how they left, on the same five-step scale as everywhere else. */
export function MoodShift({ mood }: { mood: MoodPair }) {
  const t = useTranslations("mood.scale");
  const h = useTranslations("history");
  const word = (n: number | null) => (n ? t(`s${n}` as "s1") : h("notSaid"));
  if (!mood.before && !mood.after) return <span className="small text-muted">{h("notSaid")}</span>;
  const [a, b] = [mood.before ?? mood.after!, mood.after ?? mood.before!];
  const at = (n: number) => (n - 1) * 25;
  return <span className="block min-w-36"><span className="relative block h-2 rounded-full bg-soft" aria-hidden="true"><span className="absolute inset-y-0 rounded-full bg-accent" style={{ insetInlineStart: `${at(Math.min(a, b))}%`, width: `${Math.max(3, Math.abs(at(a) - at(b)))}%` }} /><span className="absolute -top-1 size-4 -translate-x-1/2 rounded-full border-2 border-surface bg-accent rtl:translate-x-1/2" style={{ insetInlineStart: `${at(b)}%` }} /></span><span className="small mt-2 block text-muted">{mood.before && mood.after ? h("shift", { from: word(mood.before), to: word(mood.after) }) : word(mood.before ?? mood.after)}</span></span>;
}
export function History({ rows, names, ways, keeps }: { rows: HistoryRow[]; names: Record<string, string>; ways: Record<string, string>; keeps: boolean }) {
  const t = useTranslations("history");
  const r = useTranslations("relax");
  const locale = useLocale();
  const tz = useTimeZone() ?? "UTC";
  const router = useRouter();
  const [ask, setAsk] = useState<string | null>(null);
  const { busy, error, run } = useAction();
  return (
    <>
      <header className="mb-7 flex flex-wrap items-end justify-between gap-4"><div className="max-w-2xl"><h1 className="h1">{t("title")}</h1><p className="mt-2 text-muted">{t(keeps ? "text" : "textOff")}</p></div>
        <div className="flex flex-wrap gap-2"><a href="/api/me/export" download className="btn btn-soft btn-sm"><Icon name="download" size={20} />{t("export")}</a>{rows.length > 0 && <button className="btn btn-danger btn-sm" onClick={() => setAsk("all")}><Icon name="trash" size={20} />{t("deleteAll")}</button>}</div></header>
      <ErrorNote text={ask ? "" : error} />
      {rows.length ? <ul className="card divide-y divide-line py-2">{rows.map((s) => {
        const talk = s.kind === "CONVERSATION";
        const href = talk && !s.endedAt ? `/session/${s.id}` : `/history/${s.id}`;
        return <li key={s.id} className="grid grid-cols-[1fr_auto] items-center gap-x-5 gap-y-3 py-4 md:grid-cols-[1.4fr_1fr_1fr_auto]"><Link href={href} className="group flex items-center gap-4"><Avatar id={s.characterId} className="w-12" /><span><span className="h3 block group-hover:underline">{talk ? names[s.characterId] : r(`kinds.${s.kind as "BREATHING"}.name`)}</span><span className="small block text-muted">{showDate(s.startedAt, locale, tz, STAMP)}</span></span></Link>
          <span className="label max-md:hidden">{talk ? ways[s.modeId] : t("activity")}{talk && !s.endedAt && <span className="small block text-muted">{t("open")}</span>}</span><span className="max-md:order-last max-md:col-span-2"><MoodShift mood={s.mood} /></span>
          <button className="icon-btn" aria-label={t("deleteOne")} title={t("deleteOne")} onClick={() => setAsk(s.id)}><Icon name="trash" size={20} /></button></li>;
      })}</ul> : <div className="card py-14 text-center"><p>{t("none")}</p><Link href="/session" className="btn btn-primary mt-5">{t("first")}</Link></div>}
      <Dialog open={Boolean(ask)} onClose={() => setAsk(null)} title={t(ask === "all" ? "sureAll" : "sureOne")}><p>{t("sureText")}</p><ErrorNote text={error} /><div className="mt-6 flex flex-wrap gap-3"><button className="btn btn-danger" disabled={busy} onClick={() => run(async () => { await call(ask === "all" ? "/sessions" : `/sessions/${ask}`, "DELETE"); setAsk(null); router.refresh(); })}>{t("yes")}</button><button className="btn btn-soft" onClick={() => setAsk(null)}>{t("no")}</button></div></Dialog>
    </>
  );
}
