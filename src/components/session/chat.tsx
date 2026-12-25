"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import type { Companion as CompanionInfo, Mode } from "@/lib/catalog";
import { call, useAction } from "@/lib/client";
import { minutes } from "@/lib/dates";
import type { ChatMessage, OpenSession } from "@/lib/journey";
import type { CharacterId, Locale, ModeId } from "@/lib/locales";
import { Breathing } from "../activities/breathing";
import { Avatar, Companion, type Mood } from "../companion";
import { CompanionChooser } from "../shell/choosers";
import { Dialog, ErrorNote, MoodPicker, Switch } from "../ui/bits";
import { Icon, Logo } from "../ui/icons";
import { Scene } from "../ui/scene";
import { Recorder, type Heard } from "./recorder";
import { useSpeaking } from "./speaking";
import { SupportCard } from "./support-card";

type Line = ChatMessage & { pending?: boolean };
type Props = { session: OpenSession; cast: CompanionInfo[]; modes: Mode[]; replies: "claude" | "local" | "builtin"; canConsentAi: boolean; speech: boolean; storesAudio: boolean; keepsHistory: boolean; speakReplies: boolean; menu: ReactNode };

export function Chat({ session, cast, modes, replies, canConsentAi, speech, storesAudio, keepsHistory, speakReplies, menu }: Props) {
  const t = useTranslations("session");
  const e = useTranslations("errors");
  const n = useTranslations("nav");
  const router = useRouter();
  const [lines, setLines] = useState<Line[]>(session.messages);
  const [who, setWho] = useState<CharacterId>(session.characterId);
  const [mode, setMode] = useState<ModeId>(session.modeId);
  const [text, setText] = useState("");
  const [waiting, setWaiting] = useState(false);
  const [streaming, setStreaming] = useState(false);
  const [listening, setListening] = useState(false);
  const [urgent, setUrgent] = useState(session.supportShown);
  const [action, setAction] = useState<"breathe" | "journal" | null>(null);
  const [source, setSource] = useState<string>(replies);
  const [voiceOn, setVoiceOn] = useState(speakReplies);
  const [panel, setPanel] = useState<"breathe" | "companion" | "end" | null>(null);
  const [greet, setGreet] = useState(true);
  const [happy, setHappy] = useState(false);
  const [error, setError] = useState("");
  const [after, setAfter] = useState<number | null>(null);
  const [keep, setKeep] = useState(keepsHistory);
  const [arrived, setArrived] = useState<number | null>(session.mood.before);
  const [asks] = useState(session.mood.before === null && !session.messages.some((m) => m.author === "USER"));
  const change = useAction();
  const voice = useSpeaking(session.locale as Locale);
  const end = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLTextAreaElement>(null);
  const me = cast.find((c) => c.id === who)!;
  const nameOf = (id: CharacterId) => cast.find((c) => c.id === id)!.name;

  useEffect(() => { end.current?.scrollIntoView({ block: "nearest", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); }, [lines, waiting, action, urgent]);
  const mood: Mood = listening ? "listening" : waiting ? "thinking" : streaming || voice.speaking ? "speaking" : urgent ? "caring" : happy ? "happy" : text ? "listening" : "idle";

  const send = useCallback(async (words: string, heard?: Heard) => {
    voice.stop(); setError(""); setAction(null); setWaiting(true); setHappy(false);
    const now = new Date().toISOString();
    const temp = `u${Date.now()}`;
    setLines((l) => [...l, { id: temp, author: "USER", text: words, characterId: who, modeId: mode, at: now, ...(heard?.recordingId ? { voice: { id: heard.recordingId, seconds: heard.seconds ?? 0, hasAudio: Boolean(heard.hasAudio) } } : {}) }]);
    const reply = `c${Date.now()}`;
    let full = "";
    const show = () => setLines((l) => l.some((m) => m.id === reply) ? l.map((m) => (m.id === reply ? { ...m, text: full } : m)) : [...l, { id: reply, author: "COMPANION", text: full, characterId: who, modeId: mode, at: now, pending: true }]);
    try {
      const r = await fetch(`/api/sessions/${session.id}/messages`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: words, ...(heard?.recordingId ? { recordingId: heard.recordingId } : {}) }) });
      if (!r.ok || !r.body) {
        const code = (await r.json().catch(() => ({}))).error ?? "server";
        setLines((l) => l.filter((m) => m.id !== temp)); setText(words); setError(e.has(code) ? e(code) : e("server")); return;
      }
      const reader = r.body.pipeThrough(new TextDecoderStream()).getReader();
      let rest = "";
      let finished = false;
      for (;;) {
        const { value, done } = await reader.read();
        rest += value ?? "";
        const rows = rest.split("\n"); rest = rows.pop() ?? "";
        for (const row of rows) {
          if (!row) continue;
          const ev = JSON.parse(row);
          if (ev.source && ev.source !== "safety") setSource(ev.source);
          if (ev.type === "delta") { full += ev.text; setWaiting(false); setStreaming(true); show(); }
          if (ev.type === "replace") { full = ev.text; setWaiting(false); show(); }
          if (ev.type === "urgent") setUrgent(true);
          if (ev.type === "action") setAction(ev.action);
          if (ev.type === "error") setError(e("server"));
          if (ev.type === "done") finished = true;
        }
        if (done) break;
      }
      if (finished && voiceOn && full) voice.speak(full, me.voice);
      setLines((l) => l.map((m) => (m.id === reply ? { ...m, pending: false } : m)));
    } catch { setError(e("offline")); }
    finally { setWaiting(false); setStreaming(false); box.current?.focus(); }
  }, [e, me.voice, mode, session.id, voice, voiceOn, who]);

  const submit = (ev?: FormEvent) => { ev?.preventDefault(); const words = text.trim(); if (!words || waiting || streaming) return; setText(""); void send(words); };
  const swap = (patch: { characterId?: CharacterId; modeId?: ModeId }) => change.run(async () => {
    const r = await call<{ message: ChatMessage | null }>(`/sessions/${session.id}`, "PATCH", patch);
    if (patch.modeId) setMode(patch.modeId);
    if (patch.characterId) { setWho(patch.characterId); setGreet(true); setPanel(null); voice.stop(); }
    if (r.message) setLines((l) => [...l, r.message!]);
  });
  const finish = (save: boolean) => change.run(async () => { await call(`/sessions/${session.id}`, "PATCH", { end: { save, moodAfter: after } }); voice.stop(); router.push(save ? `/history/${session.id}` : "/dashboard"); router.refresh(); });
  const removeVoice = (id: string) => change.run(async () => { await call(`/recordings/${id}`, "DELETE"); setLines((l) => l.filter((m) => m.voice?.id !== id)); });
  const busy = waiting || streaming;

  return (
    <div className="flex h-dvh flex-col">
      <header className="talkbar relative z-20 flex items-center gap-2 border-b border-line px-4 py-2.5 sm:px-8"><Link href="/" className="brand" aria-label="MindEase" lang="en"><Logo /><span className="max-sm:hidden">MindEase</span></Link>
        <div className="ms-auto flex items-center gap-2"><Link href="/help" className="btn btn-soft btn-sm">{n("urgent")}</Link><button className="btn btn-line btn-sm" onClick={() => setPanel("end")}>{t("end")}</button>{menu}</div></header>
      <main id="main" className="mx-auto grid min-h-0 w-full max-w-[1320px] flex-1 gap-10 px-4 py-4 sm:px-8 lg:grid-cols-[minmax(260px,360px)_minmax(0,1fr)] lg:py-7">
      <section className="flex min-h-0 flex-col lg:order-2" aria-label={t("conversation")}>
        <div className="mb-3 flex items-center gap-3 lg:hidden"><Avatar id={who} className="w-12" /><div className="min-w-0"><h1 className="h2 truncate">{me.name}</h1><p className="small text-muted">{modes.find((m) => m.id === mode)?.name}</p></div>
          <button className="btn btn-soft btn-sm ms-auto" onClick={() => setPanel("companion")}>{t("change")}</button></div>
        <ol className="min-h-0 flex-1 space-y-5 overflow-y-auto pb-4 pe-1" aria-live="polite" aria-busy={busy}>
          {lines.map((m, i) => m.author === "COMPANION" ? (
            <li key={m.id} className="rise max-w-[44rem] pe-6"><div className="small mb-1 text-muted">{(i === 0 || lines[i - 1].characterId !== m.characterId || lines[i - 1].author === "USER") && nameOf(m.characterId)}</div><p className="quote whitespace-pre-line">{m.text}</p>
              {voice.available && !m.pending && <button className="small mt-1 inline-flex min-h-8 items-center gap-1.5 text-muted hover:text-ink" onClick={() => voice.speak(m.text, cast.find((c) => c.id === m.characterId)!.voice)}><Icon name="sound" size={18} />{t("listen")}</button>}</li>
          ) : (
            <li key={m.id} className="rise ms-auto w-fit max-w-[min(38rem,86%)] rounded-3xl rounded-ee-md bg-soft5 px-5 py-3"><p className="whitespace-pre-line">{m.text || <em>{t("textRemoved")}</em>}</p>
              {m.voice && <div className="mt-2"><VoiceNote voice={m.voice} onDelete={() => removeVoice(m.voice!.id)} /></div>}</li>
          ))}
          {asks && lines.length < 3 && <li className="max-w-lg"><p className="label mb-2">{t(arrived ? "arriveSaved" : "arrive")}</p><MoodPicker compact value={arrived} onChange={(v) => void change.run(async () => { await call(`/sessions/${session.id}`, "PATCH", { moodBefore: v }); setArrived(v); })} /></li>}
          {waiting && <li className="label flex items-center gap-2 text-muted" role="status"><span className="flex gap-1" aria-hidden="true">{[0, 1, 2].map((i) => <span key={i} className="twinkle size-2 rounded-full bg-accent" style={{ animationDelay: `${i * .3}s` }} />)}</span>{t("thinking", { name: me.name })}</li>}
          {action && !urgent && <li>{action === "breathe" ? <button className="btn btn-soft" onClick={() => setPanel("breathe")}><Icon name="leaf" size={20} />{t("breathe")}</button> : <Link href="/journal" className="btn btn-soft"><Icon name="pen" size={20} />{t("write")}</Link>}</li>}
          {urgent && <li className="lg:hidden"><SupportCard /></li>}
          <li aria-hidden="true"><div ref={end} /></li>
        </ol>
        {urgent && <div className="mb-3 max-lg:hidden"><SupportCard /></div>}
        <ErrorNote text={error || change.error} />
        <form onSubmit={submit} className="mt-2 flex flex-wrap items-end gap-2 rounded-3xl bg-surface p-2.5 shadow-[inset_0_0_0_1.5px_var(--field)] focus-within:shadow-[inset_0_0_0_2.5px_var(--accent)]">
          {speech && <Recorder sessionId={session.id} disabled={busy} storesAudio={storesAudio} onListening={setListening} onText={(words) => { setText((x) => (x ? `${x} ${words}` : words)); box.current?.focus(); }} onVoice={(h) => void send(h.text, h)} />}
          <label className="min-w-0 flex-1"><span className="sr-only">{t("message")}</span><textarea ref={box} rows={1} value={text} maxLength={4000} placeholder={t("placeholder")} onChange={(ev) => setText(ev.target.value)}
            onKeyDown={(ev) => { if (ev.key === "Enter" && !ev.shiftKey && !ev.nativeEvent.isComposing) { ev.preventDefault(); submit(); } }} className="field-sizing-content max-h-40 min-h-12 w-full resize-none bg-transparent px-3 py-3 outline-none placeholder:text-muted" /></label>
          <button className="icon-btn size-12 rounded-full bg-primary text-on-primary hover:bg-primary-deep!" disabled={busy || !text.trim()} aria-label={t("send")} title={t("send")}><Icon name="send" /></button>
        </form>
        <p className="small mt-2 text-muted">{t(source === "claude" ? "byClaude" : source === "local" ? "byLocal" : "byBuiltin")} {source !== "claude" && canConsentAi && <Link href="/settings#privacy" className="link">{t("allowAi")}</Link>}</p>
      </section>
      <aside className="hidden min-h-0 flex-col gap-4 overflow-y-auto lg:flex" aria-label={t("details")}>
        <Scene companion={who} className="flex min-h-56 flex-1 items-end justify-center rounded-3xl pt-5"><Companion key={who} id={who} mood={mood} greet={greet} label={me.name} className="absolute inset-x-0 bottom-0 mx-auto h-[92%] max-h-96" /></Scene>
        <div><h1 className="h2">{me.name}</h1><p className="small text-muted">{me.role}</p></div>
        <div role="group" aria-label={t("change")} className="grid grid-cols-4 gap-1.5">{cast.map((c) => <button key={c.id} type="button" disabled={change.busy || busy} aria-pressed={c.id === who} onClick={() => c.id !== who && void swap({ characterId: c.id })} className="choice small flex flex-col items-center gap-1 px-1 py-2 leading-tight font-medium"><Avatar id={c.id} className="w-11" />{c.short}</button>)}</div>
        <ModeTabs modes={modes} value={mode} disabled={change.busy} onChange={(modeId) => swap({ modeId })} />
        <VoiceSwitch on={voiceOn} available={voice.available} onChange={(v) => { setVoiceOn(v); if (!v) voice.stop(); void call("/me", "PATCH", { speakReplies: v }).catch(() => {}); }} />
        <button className="btn btn-soft" onClick={() => setPanel("breathe")}><Icon name="leaf" size={20} />{t("breathe")}</button>
      </aside>
      </main>

      <Dialog open={panel === "companion"} onClose={() => setPanel(null)} title={t("changeTitle")}><p className="mb-4 text-muted">{t("changeText")}</p><CompanionChooser cast={cast} small value={who} onChange={(characterId) => swap({ characterId })} />
        <div className="mt-5 lg:hidden"><ModeTabs modes={modes} value={mode} disabled={change.busy} onChange={(modeId) => swap({ modeId })} /><VoiceSwitch on={voiceOn} available={voice.available} onChange={setVoiceOn} /></div><ErrorNote text={change.error} /></Dialog>
      <Dialog open={panel === "breathe"} onClose={() => setPanel(null)} title={t("breathe")}><Scene companion={who} className="rounded-2xl py-6"><Breathing length={60} onDone={() => { setPanel(null); setHappy(true); }} /></Scene></Dialog>
      <Dialog open={panel === "end"} onClose={() => setPanel(null)} title={t("endTitle")}>
        <p className="quote mb-5">{me.farewell}</p><p className="label mb-2">{t("moodAfter")}</p><MoodPicker compact value={after} onChange={setAfter} />
        <div className="mt-4"><Switch label={t("save")} hint={t(keep ? "saveHint" : "forgetHint")} checked={keep} onChange={setKeep} /></div><ErrorNote text={change.error} />
        <button className="btn btn-primary mt-4 w-full" disabled={change.busy} onClick={() => finish(keep)}>{t(keep ? "endSave" : "endForget")}</button>
      </Dialog>
    </div>
  );
}

function ModeTabs({ modes, value, onChange, disabled }: { modes: Mode[]; value: ModeId; onChange: (m: ModeId) => void; disabled: boolean }) {
  const t = useTranslations("common");
  return <div><div role="group" aria-label={t("mode")} className="grid grid-cols-3 gap-1 rounded-2xl bg-soft p-1">{modes.map((m) => <button key={m.id} type="button" disabled={disabled} aria-pressed={m.id === value} onClick={() => m.id !== value && onChange(m.id)} className={`label min-h-11 rounded-xl px-1.5 leading-tight ${m.id === value ? "bg-surface font-semibold" : ""}`}>{m.name}</button>)}</div><p className="small mt-2 text-muted">{modes.find((m) => m.id === value)?.about}</p></div>;
}
function VoiceSwitch({ on, available, onChange }: { on: boolean; available: boolean | null; onChange: (v: boolean) => void }) {
  const t = useTranslations("session");
  return <Switch label={t("aloud")} hint={t(available === false ? "noVoice" : "aloudHint")} checked={on && available !== false} disabled={available === false} onChange={onChange} />;
}
export function VoiceNote({ voice, onDelete }: { voice: NonNullable<ChatMessage["voice"]>; onDelete?: () => void }) {
  const t = useTranslations("voice");
  return <div className="flex flex-wrap items-center gap-2">{voice.hasAudio ? <audio controls preload="none" src={`/api/recordings/${voice.id}`} className="h-10 max-w-full" aria-label={t("yours")} /> : <span className="small inline-flex items-center gap-1.5"><Icon name="mic" size={16} />{t("spokenNote", { length: minutes(voice.seconds) })}</span>}{onDelete && <button className="icon-btn" onClick={onDelete} aria-label={t("deleteNote")} title={t("deleteNote")}><Icon name="trash" size={18} /></button>}</div>;
}
