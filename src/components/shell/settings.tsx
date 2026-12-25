"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState, type ReactNode } from "react";
import type { Companion, Mode } from "@/lib/catalog";
import { call, useAction } from "@/lib/client";
import { type CharacterId, type ModeId } from "@/lib/locales";
import { Dialog, ErrorNote, Switch } from "../ui/bits";
import { Icon } from "../ui/icons";
import { Field } from "./auth-form";
import { CompanionChooser, ModeChooser } from "./choosers";
import { SignOut } from "./controls";
import { Preferences } from "./menu";

const Block = ({ id, title, children }: { id?: string; title: string; children: ReactNode }) => <section id={id} className="card scroll-mt-24"><h2 className="h2 mb-4">{title}</h2>{children}</section>;
type Props = { name: string; email: string; prefs: { characterId: string; modeId: string; keepHistory: boolean; speakReplies: boolean; reminderTime: string | null }; consents: Record<"sensitive_data" | "ai_processing" | "audio_storage", boolean>; cast: Companion[]; modes: Mode[]; ai: "claude" | "local" | "builtin" };
export function Settings({ name, email, prefs, consents, cast, modes, ai }: Props) {
  const t = useTranslations("settings");
  const c = useTranslations("common");
  const a = useTranslations("auth");
  const o = useTranslations("onboarding");
  const s = useTranslations("session");
  const router = useRouter();
  const main = useAction();
  const pass = useAction();
  const gone = useAction();
  const [note, setNote] = useState("");
  const [closing, setClosing] = useState(false);
  const [time, setTime] = useState(prefs.reminderTime ?? "20:00");
  const save = (patch: object) => { setNote(""); void main.run(async () => { await call("/me", "PATCH", patch); setNote(t("saved")); router.refresh(); }); };
  const consent = (kind: string, granted: boolean) => { setNote(""); void main.run(async () => { await call("/consents", "POST", { kind, granted }); setNote(t("saved")); router.refresh(); }); };
  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="h1 mb-7">{t("title")}</h1>
      <div className="fixed end-4 top-24 z-30" role="status">{note && <p key={note} className="rise label rounded-xl bg-primary px-4 py-2 text-on-primary">{note}</p>}</div><ErrorNote text={main.error} />
      <div className="grid gap-6">
        <Block title={t("you")}><form className="flex flex-wrap items-end gap-3" onSubmit={(e) => { e.preventDefault(); save({ name: new FormData(e.currentTarget).get("name") }); }}><div className="min-w-52 flex-1"><Field label={a("name")} name="name" defaultValue={name} required maxLength={60} /></div><button className="btn btn-soft">{t("save")}</button></form><p className="small mt-3 text-muted"><bdi>{email}</bdi></p></Block>
        <Block title={t("look")}><div className="max-w-md"><Preferences /></div></Block>
        <Block title={t("companion")}><CompanionChooser cast={cast} value={prefs.characterId as CharacterId} onChange={(characterId) => save({ characterId })} /><h3 className="h3 mb-3 mt-6">{c("mode")}</h3><ModeChooser modes={modes} value={prefs.modeId as ModeId} onChange={(modeId) => save({ modeId })} /></Block>
        <Block title={t("speak")}><Switch label={t("speak")} hint={s("aloudHint")} checked={prefs.speakReplies} onChange={(speakReplies) => save({ speakReplies })} /></Block>
        <Block title={t("reminder")}><Switch label={t("reminderOn")} hint={t("reminderHint")} checked={Boolean(prefs.reminderTime)} onChange={(on) => save({ reminderTime: on ? time : null })} />{prefs.reminderTime && <div className="mt-2 flex flex-wrap items-end gap-3"><label className="label">{t("time")}<input type="time" className="input mt-1.5" value={time} onChange={(e) => setTime(e.target.value)} onBlur={() => time && time !== prefs.reminderTime && save({ reminderTime: time })} /></label><a href="/api/reminder" download className="btn btn-soft"><Icon name="bell" size={20} />{t("calendar")}</a></div>}</Block>
        <Block id="privacy" title={t("privacy")}><div className="divide-y divide-line"><Switch label={o("history")} hint={o("historyHint")} checked={prefs.keepHistory} onChange={(keepHistory) => save({ keepHistory })} /><Switch label={o("audio")} hint={o("audioHint")} checked={consents.audio_storage} onChange={(v) => consent("audio_storage", v)} />{ai === "claude" ? <Switch label={o("ai")} hint={o("aiHint")} checked={consents.ai_processing} onChange={(v) => consent("ai_processing", v)} /> : <p className="py-3 text-muted">{t(ai === "local" ? "localAi" : "noAi")}</p>}<Switch label={o("data")} hint={t("dataHint")} checked={consents.sensitive_data} onChange={(v) => consent("sensitive_data", v)} /></div><Link href="/privacy" className="link label mt-3 inline-block">{o("privacy")}</Link></Block>
        <Block title={t("password")}><form className="grid gap-4 sm:max-w-md" onSubmit={(e) => { e.preventDefault(); const form = e.currentTarget; const f = new FormData(form); setNote(""); void pass.run(async () => { await call("/auth/password", "POST", { current: f.get("current"), next: f.get("next") }); form.reset(); setNote(t("passwordDone")); }); }}><Field label={t("current")} name="current" type="password" autoComplete="current-password" required dir="ltr" /><Field label={a("newPassword")} name="next" type="password" autoComplete="new-password" minLength={10} maxLength={128} required hint={a("passwordHint")} dir="ltr" /><ErrorNote text={pass.error} /><button className="btn btn-soft w-fit" disabled={pass.busy}>{t("changePassword")}</button></form></Block>
        <Block title={t("data")}><p className="mb-4 max-w-prose text-muted">{t("dataText")}</p><div className="flex flex-wrap gap-3"><a href="/api/me/export" download className="btn btn-soft"><Icon name="download" size={20} />{t("export")}</a><button className="btn btn-danger" onClick={() => setClosing(true)}><Icon name="trash" size={20} />{t("close")}</button></div></Block>
        <SignOut className="btn btn-soft w-fit" />
      </div>
      <Dialog open={closing} onClose={() => setClosing(false)} title={t("closeTitle")}><p className="mb-5">{t("closeText")}</p><form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); void gone.run(async () => { await call("/me", "DELETE", { password: f.get("password") }); location.assign("/"); }); }}><Field label={a("password")} name="password" type="password" autoComplete="current-password" required dir="ltr" /><ErrorNote text={gone.error} /><button className="btn btn-danger" disabled={gone.busy}>{t("closeButton")}</button></form></Dialog>
    </div>
  );
}
