"use client";
import { useRouter } from "next/navigation";
import { useLocale, useTimeZone, useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { call, useAction } from "@/lib/client";
import { FULL, showDate } from "@/lib/dates";
import type { JournalItem } from "@/lib/journey";
import { ErrorNote } from "../ui/bits";
import { Icon } from "../ui/icons";
export function Journal({ entries }: { entries: JournalItem[] }) {
  const t = useTranslations("journal");
  const locale = useLocale();
  const tz = useTimeZone() ?? "UTC";
  const router = useRouter();
  const prompts = t.raw("prompts") as string[];
  const [n, setN] = useState(Math.floor(Date.now() / 86_400_000) % prompts.length);
  const [editing, setEditing] = useState<JournalItem | null>(null);
  const [text, setText] = useState("");
  const box = useRef<HTMLTextAreaElement>(null);
  const { busy, error, run } = useAction();
  const prompt = editing ? editing.prompt : prompts[n];
  return (
    <>
      <header className="mb-7 max-w-2xl"><h1 className="h1">{t("title")}</h1><p className="mt-2 text-muted">{t("text")}</p></header>
      <div className="grid items-start gap-6 lg:grid-cols-[7fr_5fr]">
        <form className="card grid gap-4 lg:sticky lg:top-24" onSubmit={(e) => { e.preventDefault(); void run(async () => { await call(editing ? `/journal/${editing.id}` : "/journal", editing ? "PUT" : "POST", { prompt, text }); setText(""); setEditing(null); router.refresh(); }); }}>
          <div className="flex items-start justify-between gap-3"><h2 className="h2" id="prompt">{prompt || t("free")}</h2>{!editing && <button type="button" className="icon-btn" onClick={() => setN((n + 1) % prompts.length)} aria-label={t("another")} title={t("another")}><Icon name="redo" /></button>}</div>
          <textarea ref={box} aria-labelledby="prompt" className="input min-h-64" maxLength={20000} value={text} onChange={(e) => setText(e.target.value)} placeholder={t("placeholder")} /><ErrorNote text={error} />
          <div className="flex gap-3"><button className="btn btn-primary" disabled={busy || !text.trim()}>{t(editing ? "update" : "save")}</button>{editing && <button type="button" className="btn btn-soft" onClick={() => { setEditing(null); setText(""); }}>{t("cancel")}</button>}</div>
        </form>
        <section aria-labelledby="past"><h2 id="past" className="h2 mb-3">{t("past")}</h2>{entries.length ? <ul className="grid gap-4">{entries.map((j) => <li key={j.id} className="card"><p className="small text-muted">{showDate(j.at, locale, tz, FULL)}</p>{j.prompt && <h3 className="h3 mt-1">{j.prompt}</h3>}<p className="mt-2 line-clamp-6 whitespace-pre-line">{j.text}</p>
          <div className="-mb-2 -ms-2 mt-2 flex"><button className="icon-btn" aria-label={t("edit")} title={t("edit")} onClick={() => { setEditing(j); setText(j.text); box.current?.focus(); }}><Icon name="pen" size={20} /></button><button className="icon-btn" aria-label={t("delete")} title={t("delete")} onClick={() => confirm(t("sure")) && run(async () => { await call(`/journal/${j.id}`, "DELETE"); router.refresh(); })}><Icon name="trash" size={20} /></button></div></li>)}</ul> : <p className="text-muted">{t("none")}</p>}</section>
      </div>
    </>
  );
}
