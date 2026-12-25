"use client";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import type { Companion as CompanionInfo, Mode } from "@/lib/catalog";
import { call, useAction } from "@/lib/client";
import type { CharacterId, ModeId } from "@/lib/locales";
import { Companion } from "../companion";
import { CompanionChooser, ModeChooser } from "../shell/choosers";
import { ErrorNote, MoodPicker } from "../ui/bits";
import { Scene } from "../ui/scene";
export function Begin({ cast, modes, who: first, mode: firstMode, now }: { now: boolean; cast: CompanionInfo[]; modes: Mode[]; who: CharacterId; mode: ModeId }) {
  const t = useTranslations("begin");
  const router = useRouter();
  const [who, setWho] = useState(first);
  const [mode, setMode] = useState(firstMode);
  const [mood, setMood] = useState<number | null>(null);
  const { busy, error, run } = useAction();
  const c = cast.find((x) => x.id === who)!;
  const open = (replace: boolean) => run(async () => { const { id } = await call<{ id: string }>("/sessions", "POST", { characterId: who, modeId: mode, moodBefore: mood }); router[replace ? "replace" : "push"](`/session/${id}`); });
  // Someone who pressed Start before signing in goes straight to the conversation.
  const once = useRef(false);
  useEffect(() => { if (now && !once.current) { once.current = true; void open(true); } });
  if (now && !error) return <div role="status" className="grid place-items-center gap-4 py-16 text-center"><Companion id={who} greet className="w-44" /><h1 className="h2">{t("opening", { name: c.name })}</h1></div>;
  return (
    <div className="grid gap-8 lg:grid-cols-[5fr_7fr]">
      <Scene companion={who} className="min-h-80 rounded-[28px] lg:sticky lg:top-24 lg:h-[calc(100dvh-8rem)]"><p className="quote absolute inset-x-4 top-5 mx-auto w-fit max-w-sm rounded-3xl bg-surface px-5 py-3 text-center">{c.tagline}</p><Companion key={who} id={who} greet className="absolute inset-x-0 bottom-[5%] mx-auto h-[62%] lg:h-[54%]" label={c.name} /></Scene>
      <form onSubmit={(e) => { e.preventDefault(); void open(false); }}>
        <h1 className="h1">{t("title")}</h1><p className="mt-2 text-muted">{t("text")}</p>
        <h2 className="h3 mb-3 mt-7">{t("who")}</h2><CompanionChooser cast={cast} value={who} onChange={setWho} />
        <h2 className="h3 mb-3 mt-7">{t("how")}</h2><ModeChooser modes={modes} value={mode} onChange={setMode} />
        <h2 className="h3 mb-3 mt-7">{t("mood")}</h2><MoodPicker value={mood} onChange={setMood} />
        <div className="mt-6"><ErrorNote text={error} /></div><button className="btn btn-primary mt-3 w-full sm:w-auto" disabled={busy}>{t("start", { name: c.name })}</button>
      </form>
    </div>
  );
}
