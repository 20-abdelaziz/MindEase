"use client";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState } from "react";
import type { Companion as CompanionInfo, Mode } from "@/lib/catalog";
import { call, useAction } from "@/lib/client";
import type { CharacterId, ModeId } from "@/lib/locales";
import { Companion } from "../companion";
import { ErrorNote, Switch } from "../ui/bits";
import { Icon, Logo } from "../ui/icons";
import { Scene } from "../ui/scene";
import { CompanionChooser, ModeChooser } from "./choosers";
import { ProfileMenu } from "./menu";

export function Onboarding({ cast, modes, hasAi, name, first }: { first: CharacterId; cast: CompanionInfo[]; modes: Mode[]; hasAi: boolean; name: string }) {
  const t = useTranslations("onboarding");
  const [step, setStep] = useState(0);
  const [who, setWho] = useState<CharacterId>(first);
  const [way, setWay] = useState<ModeId>("listening");
  const [agree, setAgree] = useState({ data: false, history: false, ai: false, audio: false });
  const { busy, error, run } = useAction();
  const chosen = cast.find((c) => c.id === who)!;
  const finish = () => run(async () => {
    const say = (kind: string, granted: boolean) => call("/consents", "POST", { kind, granted });
    await say("sensitive_data", true);
    await say("ai_processing", agree.ai);
    await say("audio_storage", agree.audio);
    await call("/me", "PATCH", { characterId: who, modeId: way, keepHistory: agree.history, onboarded: true });
    const { id } = await call<{ id: string }>("/sessions", "POST", { characterId: who, modeId: way });
    location.assign(`/session/${id}`);
  });
  return (
    <div className="grid min-h-dvh lg:grid-cols-[5fr_6fr]">
      <Scene companion={who} className="min-h-80 lg:m-3 lg:rounded-[28px]">
        <div className="absolute inset-x-0 top-6 z-10 px-6 text-center lg:top-14"><p className="quote mx-auto w-fit max-w-md rounded-3xl bg-surface px-6 py-3" aria-live="polite">{step === 1 ? chosen.tagline : step === 2 ? chosen.welcome[way] : t("hello", { name })}</p></div>
        <Companion key={who} id={who} greet className="absolute inset-x-0 bottom-[5%] mx-auto h-[58%] lg:h-[52%]" />
      </Scene>
      <div className="flex flex-col px-4 py-4 sm:px-10">
        <div className="flex items-center"><Logo /><span className="small ms-3 text-muted">{t("step", { n: step + 1 })}</span><div className="ms-auto"><ProfileMenu name={name} /></div></div>
        <main id="main" className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center py-8">
          <h1 className="h1">{t(`t${step + 1}` as "t1")}</h1><p className="mb-6 mt-2 text-muted">{t(`p${step + 1}` as "p1")}</p>
          {step === 0 && <div className="divide-y divide-line">
            <Switch label={t("data")} hint={t("dataHint")} checked={agree.data} onChange={(data) => setAgree({ ...agree, data })} />
            <Switch label={t("history")} hint={t("historyHint")} checked={agree.history} onChange={(history) => setAgree({ ...agree, history })} />
            <Switch label={t("audio")} hint={t("audioHint")} checked={agree.audio} onChange={(audio) => setAgree({ ...agree, audio })} />
            {hasAi && <Switch label={t("ai")} hint={t("aiHint")} checked={agree.ai} onChange={(ai) => setAgree({ ...agree, ai })} />}
            <p className="small pt-4 text-muted">{t("change")} <Link href="/privacy" className="link">{t("privacy")}</Link></p>
          </div>}
          {step === 1 && <CompanionChooser cast={cast} value={who} onChange={setWho} />}
          {step === 2 && <ModeChooser modes={modes} value={way} onChange={setWay} />}
          <div className="mt-5"><ErrorNote text={error} /></div>
          <div className="mt-5 flex items-center justify-between gap-3">
            {step > 0 ? <button className="btn btn-soft" onClick={() => setStep(step - 1)}><Icon name="back" size={20} />{t("back")}</button> : <span />}
            <button className="btn btn-primary" disabled={busy || !agree.data} onClick={() => (step < 2 ? setStep(step + 1) : finish())}>{step < 2 ? t("next") : t("finish")}</button>
          </div>
          {!agree.data && <p className="small mt-3 text-end text-muted">{t("needData")}</p>}
        </main>
      </div>
    </div>
  );
}
