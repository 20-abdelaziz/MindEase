"use client";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { call } from "@/lib/client";
import type { CharacterId } from "@/lib/locales";
import { Companion } from "../companion";
import { MoodPicker } from "../ui/bits";
import { Icon } from "../ui/icons";
import { Scene } from "../ui/scene";
import { Breathing } from "./breathing";

const KINDS = ["BREATHING", "GROUNDING", "BODY_SCAN", "KIND_WORDS"] as const;
type Kind = (typeof KINDS)[number];
export function Relax({ companion, signedIn, keeps }: { companion: CharacterId; signedIn: boolean; keeps: boolean }) {
  const t = useTranslations("relax");
  const [kind, setKind] = useState<Kind>("BREATHING");
  const [length, setLength] = useState(60);
  const [step, setStep] = useState(0);
  const [done, setDone] = useState<number | null>(null);
  const [saved, setSaved] = useState<"no" | "yes" | "error">("no");
  const started = useRef(0);
  useEffect(() => { started.current = Date.now(); }, [kind]);
  const choose = (k: Kind) => { setKind(k); setStep(0); setDone(null); setSaved("no"); started.current = Date.now(); };
  const steps = kind === "BREATHING" ? [] : (t.raw(`steps.${kind}`) as string[]);
  const save = async (moodAfter: number) => { try { const r = await call<{ saved: boolean }>("/sessions", "POST", { activity: { kind, seconds: Math.min(3600, Math.max(1, Math.round(done ?? 1))), moodAfter } }); setSaved(r.saved ? "yes" : "no"); } catch { setSaved("error"); } };
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
      <Scene companion={companion} className="flex min-h-[34rem] flex-col items-center justify-between rounded-3xl px-4 pt-8">
        {done !== null ? (
          <div className="rise w-full max-w-lg rounded-3xl bg-surface p-6" role="status"><h2 className="h2">{t("doneTitle")}</h2>
            {signedIn && keeps ? saved === "yes" ? <p className="mt-2">{t("saved")}</p> : <><p className="mb-4 mt-1 text-muted">{t("doneAsk")}</p><MoodPicker compact value={null} onChange={save} />{saved === "error" && <p className="label mt-3 text-danger">{t("notSaved")}</p>}</> : <p className="mt-2">{signedIn ? t("notKept") : t("guest")} {!signedIn && <Link href="/register" className="link">{t("join")}</Link>}</p>}
            <button className="btn btn-soft mt-5" onClick={() => choose(kind)}>{t("again")}</button></div>
        ) : kind === "BREATHING" ? <Breathing key={length} length={length} large onDone={setDone} /> : (
          <div className="w-full max-w-lg rounded-3xl bg-surface p-6 text-center sm:p-8"><p className="small text-muted">{t("stepOf", { n: step + 1, total: steps.length })}</p><p key={step} className="quote rise mt-2 min-h-24" aria-live="polite">{steps[step]}</p>
            <div className="mt-5 flex justify-center gap-3">{step > 0 && <button className="btn btn-soft" onClick={() => setStep(step - 1)}>{t("previous")}</button>}<button className="btn btn-primary" onClick={() => (step < steps.length - 1 ? setStep(step + 1) : setDone((Date.now() - started.current) / 1000))}>{step < steps.length - 1 ? t("nextStep") : t("finish")}</button></div></div>
        )}
        <Companion id={companion} mood={done !== null ? "happy" : "idle"} className="mt-8 w-32 sm:w-40" />
      </Scene>
      <div>
        <div role="radiogroup" aria-label={t("activities")} className="grid gap-2.5">{KINDS.map((k) => <label key={k} className="choice block p-4"><input type="radio" name="activity" className="sr-only" checked={k === kind} onChange={() => choose(k)} /><span className="h3 block">{t(`kinds.${k}.name`)}</span><span className="small block text-muted">{t(`kinds.${k}.text`)}</span></label>)}</div>
        {kind === "BREATHING" && <fieldset className="mt-5"><legend className="label mb-2">{t("length")}</legend><div className="flex gap-2">{[60, 180, 300].map((s) => <button key={s} aria-pressed={s === length} className="choice label min-h-11 flex-1" onClick={() => { setDone(null); setLength(s); }}>{t("minutes", { n: s / 60 })}</button>)}</div></fieldset>}
        <p className="small mt-5 flex gap-2 text-muted"><Icon name="leaf" size={18} />{t("care")}</p>
      </div>
    </div>
  );
}
