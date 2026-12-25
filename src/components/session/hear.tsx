"use client";
import { useLocale, useTranslations } from "next-intl";
import type { Companion } from "@/lib/catalog";
import { Icon } from "../ui/icons";
import { useSpeaking } from "./speaking";
/** Plays the welcome line with a voice installed on this device. */
export function Hear({ companion }: { companion: Companion }) {
  const t = useTranslations("companions");
  const s = useTranslations("session");
  const voice = useSpeaking(useLocale());
  if (voice.available === false) return <p className="small text-muted">{s("noVoice")}</p>;
  return <button className="btn btn-soft" disabled={!voice.available} onClick={() => (voice.speaking ? voice.stop() : voice.speak(companion.welcome.listening, companion.voice))}><Icon name={voice.speaking ? "stop" : "sound"} size={20} />{t(voice.speaking ? "stop" : "hear")}</button>;
}
