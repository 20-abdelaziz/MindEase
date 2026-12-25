"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLocale, useTimeZone, useTranslations } from "next-intl";
import type { Companion as CompanionInfo, Mode } from "@/lib/catalog";
import { call, useAction } from "@/lib/client";
import { STAMP, showDate } from "@/lib/dates";
import type { OpenSession } from "@/lib/journey";
import { MoodShift } from "../shell/history";
import { ErrorNote } from "../ui/bits";
import { Icon } from "../ui/icons";
import { VoiceNote } from "./chat";
export function PastSession({ session, cast, modes }: { session: OpenSession; cast: CompanionInfo[]; modes: Mode[] }) {
  const t = useTranslations("history");
  const r = useTranslations("relax");
  const v = useTranslations("voice");
  const locale = useLocale();
  const router = useRouter();
  const { busy, error, run } = useAction();
  const talk = session.kind === "CONVERSATION";
  const name = (id: string) => cast.find((c) => c.id === id)!.name;
  const drop = (id: string, part?: string) => run(async () => { await call(`/recordings/${id}${part ? `?part=${part}` : ""}`, "DELETE"); router.refresh(); });
  return (
    <div className="mx-auto max-w-3xl">
      <Link href="/history" className="label inline-flex min-h-11 items-center gap-2 text-muted hover:text-ink"><Icon name="back" size={20} />{t("back")}</Link>
      <header className="mb-8 mt-3 flex flex-wrap items-end justify-between gap-5"><div><h1 className="h1">{talk ? t("with", { name: name(session.characterId) }) : r(`kinds.${session.kind as "BREATHING"}.name`)}</h1><p className="mt-1 text-muted">{showDate(session.startedAt, locale, useTimeZone() ?? "UTC", STAMP)}{talk && ` · ${modes.find((m) => m.id === session.modeId)?.name}`}</p></div><MoodShift mood={session.mood} /></header>
      <ErrorNote text={error} />
      <ol className="space-y-6">{session.messages.map((m) => <li key={m.id} className={m.author === "USER" ? "ms-auto w-fit max-w-[88%] rounded-3xl rounded-ee-md bg-soft5 px-5 py-3" : "pe-6"}>{m.author === "COMPANION" && <p className="small text-muted">{name(m.characterId)}</p>}<p className={`whitespace-pre-line ${m.author === "COMPANION" ? "quote" : ""}`} dir="auto">{m.text || <em>{t("textRemoved")}</em>}</p>
        {m.voice && <div className="mt-2"><VoiceNote voice={m.voice} /><div className="small mt-1 flex flex-wrap gap-x-4">{m.voice.hasAudio && <button className="link min-h-8" disabled={busy} onClick={() => drop(m.voice!.id, "audio")}>{v("dropAudio")}</button>}{m.text && <button className="link min-h-8" disabled={busy} onClick={() => drop(m.voice!.id, "transcript")}>{v("dropText")}</button>}<button className="link min-h-8" disabled={busy} onClick={() => drop(m.voice!.id)}>{v("dropBoth")}</button></div></div>}</li>)}</ol>
      <button className="btn btn-danger mt-10" disabled={busy} onClick={() => confirm(`${t("sureOne")} ${t("sureText")}`) && run(async () => { await call(`/sessions/${session.id}`, "DELETE"); router.push("/history"); router.refresh(); })}><Icon name="trash" size={20} />{t("deleteOne")}</button>
    </div>
  );
}
