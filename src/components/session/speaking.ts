"use client";
import { useCallback, useEffect, useState } from "react";
import type { Locale } from "@/lib/locales";
/** Uses only voices installed on the device, so the companion's words are never sent to a speech service. */
export function useSpeaking(locale: Locale) {
  const [voices, setVoices] = useState<SpeechSynthesisVoice[] | null>(null);
  const [speaking, setSpeaking] = useState(false);
  useEffect(() => {
    const s = window.speechSynthesis;
    if (!s) { setVoices([]); return; }
    const load = () => setVoices(s.getVoices().filter((v) => v.localService && v.lang.toLowerCase().startsWith(locale)));
    load(); s.addEventListener("voiceschanged", load);
    return () => { s.removeEventListener("voiceschanged", load); s.cancel(); };
  }, [locale]);
  const stop = useCallback(() => { window.speechSynthesis?.cancel(); setSpeaking(false); }, []);
  const speak = useCallback((text: string, tone: { pitch: number; rate: number; pick: number }) => {
    if (!voices?.length) return;
    const u = new SpeechSynthesisUtterance(text);
    // Different companions use different installed voices when the device has more than one.
    const chosen = voices[tone.pick % voices.length];
    u.voice = chosen; u.lang = chosen.lang; u.pitch = tone.pitch; u.rate = tone.rate;
    u.onstart = () => setSpeaking(true); u.onend = u.onerror = () => setSpeaking(false);
    speechSynthesis.cancel(); speechSynthesis.speak(u);
  }, [voices]);
  return { available: voices === null ? null : voices.length > 0, speaking, speak, stop };
}
