"use client";
import { useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";
import { minutes } from "@/lib/dates";
import { LOCALES, LOCALE_NAMES, type Locale } from "@/lib/locales";
import { MAX_SECONDS, SAMPLE_RATE, isSilent, writeWav } from "@/lib/wav";
import { ErrorNote } from "../ui/bits";
import { Icon } from "../ui/icons";

const BARS = 48;
type Phase = "idle" | "asking" | "recording" | "paused" | "preparing" | "ready" | "working";
export type Heard = { text: string; recordingId?: string; seconds?: number; hasAudio?: boolean };

/** Any browser format in, 16 kHz mono WAV out, so the server only has to trust one simple format. */
async function toWav(blob: Blob) {
  const context = new AudioContext();
  try {
    const decoded = await context.decodeAudioData(await blob.arrayBuffer());
    const seconds = Math.min(decoded.duration, MAX_SECONDS);
    const offline = new OfflineAudioContext(1, Math.max(1, Math.floor(seconds * SAMPLE_RATE)), SAMPLE_RATE);
    const source = offline.createBufferSource();
    source.buffer = decoded; source.connect(offline.destination); source.start();
    const samples = (await offline.startRendering()).getChannelData(0);
    return { wav: new Blob([writeWav(samples)], { type: "audio/wav" }), seconds, silent: isSilent(samples) };
  } finally { void context.close(); }
}

export function Recorder({ sessionId, onText, onVoice, onListening, storesAudio, disabled }: {
  sessionId: string; onText: (text: string) => void; onVoice: (heard: Heard) => void; onListening: (on: boolean) => void; storesAudio: boolean; disabled: boolean;
}) {
  const t = useTranslations("voice");
  const e = useTranslations("errors");
  const locale = useLocale();
  const [phase, setPhase] = useState<Phase>("idle");
  const [spoken, setSpoken] = useState<Locale>(locale);
  const [seconds, setSeconds] = useState(0);
  const [levels, setLevels] = useState<number[]>([]);
  const [clip, setClip] = useState<{ wav: Blob; url: string; seconds: number } | null>(null);
  const [error, setError] = useState("");
  const live = useRef<{ recorder: MediaRecorder; stream: MediaStream; context: AudioContext; timer: number; keep: boolean } | null>(null);

  const release = useCallback(() => {
    const l = live.current; live.current = null;
    if (!l) return;
    clearInterval(l.timer); l.stream.getTracks().forEach((track) => track.stop()); void l.context.close();
  }, []);
  // Leaving the page always switches the microphone off.
  useEffect(() => () => { if (live.current) { live.current.keep = false; if (live.current.recorder.state !== "inactive") live.current.recorder.stop(); } release(); }, [release]);
  useEffect(() => () => { if (clip) URL.revokeObjectURL(clip.url); }, [clip]);
  useEffect(() => { onListening(phase === "recording"); }, [phase, onListening]);

  const fail = (code: string) => { setError(code); };
  async function start() {
    setError(""); setClip(null); setPhase("asking");
    let stream: MediaStream;
    try {
      if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") throw new DOMException("", "NotSupportedError");
      stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true } });
    } catch (x) {
      const name = x instanceof DOMException ? x.name : "";
      fail(t(name === "NotAllowedError" ? "denied" : name === "NotFoundError" ? "noMic" : "unsupported")); setPhase("idle"); return;
    }
    const context = new AudioContext();
    const analyser = context.createAnalyser(); analyser.fftSize = 512;
    context.createMediaStreamSource(stream).connect(analyser);
    const recorder = new MediaRecorder(stream);
    const parts: Blob[] = [];
    let elapsed = 0;
    let last = performance.now();
    const data = new Uint8Array(analyser.fftSize);
    const timer = window.setInterval(() => {
      const now = performance.now();
      if (recorder.state === "recording") {
        elapsed += (now - last) / 1000; setSeconds(elapsed);
        analyser.getByteTimeDomainData(data);
        let peak = 0; for (const v of data) peak = Math.max(peak, Math.abs(v - 128) / 128);
        setLevels((l) => [...l.slice(-(BARS - 1)), Math.min(1, peak * 1.8)]);
        if (elapsed >= MAX_SECONDS) recorder.stop();
      }
      last = now;
    }, 90);
    const handle = { recorder, stream, context, timer, keep: true };
    live.current = handle;
    recorder.ondataavailable = (ev) => { if (ev.data.size) parts.push(ev.data); };
    recorder.onstop = async () => {
      release();
      if (!handle.keep) return;
      setPhase("preparing");
      try {
        const made = await toWav(new Blob(parts, { type: recorder.mimeType }));
        if (made.silent || made.seconds < 0.4) { fail(e("no_speech")); setPhase("idle"); return; }
        setSeconds(made.seconds); setClip({ ...made, url: URL.createObjectURL(made.wav) }); setPhase("ready");
      } catch { fail(e("bad_audio")); setPhase("idle"); }
    };
    setLevels([]); setSeconds(0); recorder.start(500); setPhase("recording");
  }
  const cancel = () => { const l = live.current; if (l) { l.keep = false; if (l.recorder.state !== "inactive") l.recorder.stop(); release(); } setClip(null); setPhase("idle"); setSeconds(0); };
  async function use(purpose: "draft" | "message") {
    if (!clip) return;
    setPhase("working"); setError("");
    try {
      const r = await fetch(`/api/sessions/${sessionId}/recordings?purpose=${purpose}&language=${spoken}`, { method: "POST", headers: { "Content-Type": "audio/wav" }, body: clip.wav });
      const result = await r.json();
      if (!r.ok) { fail(e.has(result.error) ? e(result.error) : e("server")); setPhase("ready"); return; }
      setClip(null); setPhase("idle"); setSeconds(0);
      if (purpose === "draft") onText(result.text); else onVoice(result);
    } catch { fail(e("offline")); setPhase("ready"); }
  }

  if (phase === "idle" || phase === "asking") return (
    <div className="contents">
      <button type="button" className="icon-btn size-12 rounded-full bg-soft5" onClick={start} disabled={disabled || phase === "asking"} aria-label={t("start")} title={t("start")}><Icon name="mic" /></button>
      {(error || phase === "asking") && <div className="order-first basis-full">{phase === "asking" ? <p role="status" className="label rounded-xl bg-soft px-4 py-3">{t("asking")}</p> : <ErrorNote text={error} />}</div>}
    </div>
  );
  const busy = phase === "working" || phase === "preparing";
  return (
    <section aria-label={t("title")} className="basis-full rounded-2xl bg-soft p-4">
      <div className="flex items-center gap-4">
        <span className={`size-3 shrink-0 rounded-full ${phase === "recording" ? "bg-danger twinkle" : "bg-field"}`} aria-hidden="true" />
        <span className="label tabular-nums" role="timer">{minutes(seconds)}<span className="text-muted"> / {minutes(MAX_SECONDS)}</span></span>
        <span className="small text-muted" role="status">{t(phase)}</span>
      </div>
      {!clip && <div className="my-3 flex h-14 items-center gap-[3px]" aria-hidden="true" dir="ltr">{Array.from({ length: BARS }, (_, i) => <span key={i} className="min-w-0 flex-1 rounded-full bg-accent transition-[height]" style={{ height: `${8 + (levels[levels.length - BARS + i] ?? 0) * 92}%`, opacity: phase === "paused" ? .4 : 1 }} />)}</div>}
      {clip && <audio controls src={clip.url} className="my-3 w-full" aria-label={t("preview")} />}
      {clip && <label className="label mb-3 flex flex-wrap items-center gap-2">{t("spoken")}<select className="input w-auto" value={spoken} disabled={busy} onChange={(ev) => setSpoken(ev.target.value as Locale)}>{LOCALES.map((l) => <option key={l} value={l}>{LOCALE_NAMES[l]}</option>)}</select></label>}
      <ErrorNote text={error} />
      <div className="mt-3 flex flex-wrap gap-2">
        {phase === "recording" && <button type="button" className="btn btn-soft btn-sm bg-surface" onClick={() => { live.current?.recorder.pause(); setPhase("paused"); }}><Icon name="pause" size={20} />{t("pause")}</button>}
        {phase === "paused" && <button type="button" className="btn btn-soft btn-sm bg-surface" onClick={() => { live.current?.recorder.resume(); setPhase("recording"); }}><Icon name="mic" size={20} />{t("resume")}</button>}
        {(phase === "recording" || phase === "paused") && <button type="button" className="btn btn-primary btn-sm" onClick={() => live.current?.recorder.stop()}><Icon name="stop" size={20} />{t("stop")}</button>}
        {clip && <><button type="button" className="btn btn-primary btn-sm" disabled={busy} onClick={() => use("message")}><Icon name="send" size={20} />{t("send")}</button>
          <button type="button" className="btn btn-soft btn-sm bg-surface" disabled={busy} onClick={() => use("draft")}><Icon name="pen" size={20} />{t("toText")}</button>
          <button type="button" className="btn btn-soft btn-sm bg-surface" disabled={busy} onClick={start}><Icon name="redo" size={20} />{t("again")}</button></>}
        <button type="button" className="btn btn-sm btn-danger" disabled={busy} onClick={cancel}><Icon name="trash" size={20} />{t("delete")}</button>
      </div>
      <p className="small mt-3 text-muted">{phase === "working" ? t("firstTime") : storesAudio ? t("kept") : t("notKept")}</p>
    </section>
  );
}
