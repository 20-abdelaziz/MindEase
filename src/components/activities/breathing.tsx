"use client";
import { motion } from "motion/react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { minutes } from "@/lib/dates";
const IN = 4, OUT = 6;
/** Four seconds in, six seconds out. The words carry the pace too, so it works without the animation. */
export function Breathing({ length, onDone, large }: { length: number; onDone: (seconds: number) => void; large?: boolean }) {
  const t = useTranslations("relax");
  const [left, setLeft] = useState(length);
  const [running, setRunning] = useState(false);
  const done = useRef(onDone);
  useEffect(() => { done.current = onDone; });
  useEffect(() => { setLeft(length); setRunning(false); }, [length]);
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => setLeft((l) => Math.max(0, l - 1)), 1000);
    return () => clearInterval(timer);
  }, [running]);
  useEffect(() => { if (running && left === 0) { setRunning(false); done.current(length); } }, [left, running, length]);
  const at = (length - left) % (IN + OUT);
  const breathingIn = at < IN;
  const count = breathingIn ? IN - at : IN + OUT - at;
  return (
    <div className="flex flex-col items-center">
      <div className={`relative grid place-items-center ${large ? "size-64 sm:size-80" : "size-56"}`}>
        {[1, .78, .56].map((s, i) => <motion.span key={s} className="absolute inset-0 m-auto rounded-full bg-white" style={{ opacity: .22 + i * .16, width: `${s * 100}%`, height: `${s * 100}%` }}
          animate={{ scale: running && breathingIn ? 1 : .62 }} transition={{ duration: running ? (breathingIn ? IN : OUT) : 1, ease: "easeInOut" }} />)}
        <span className="relative rounded-2xl bg-white/85 px-4 py-1 text-center text-[#1f2140]"><span className="h2 block" aria-live={running ? "assertive" : "off"}>{running ? t(breathingIn ? "in" : "out") : t("ready")}</span>{running && <span className="label tabular-nums" aria-hidden="true">{count}</span>}</span>
      </div>
      <div className="mt-4 flex items-center gap-3"><span className="label rounded-full bg-surface px-4 py-2 tabular-nums" role="timer">{minutes(left)}</span>
        <button type="button" className="btn btn-primary" onClick={() => setRunning(!running)}>{running ? t("pause") : left < length && left > 0 ? t("resume") : t("begin")}</button>
        {left < length - 15 && <button type="button" className="btn bg-surface" onClick={() => { setRunning(false); onDone(length - left); }}>{t("finish")}</button>}
      </div>
    </div>
  );
}
