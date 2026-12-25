"use client";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { call, useAction } from "@/lib/client";
import { ErrorNote, MoodPicker } from "../ui/bits";
export function QuickMood({ today }: { today: number | null }) {
  const t = useTranslations("dashboard");
  const router = useRouter();
  const [value, setValue] = useState(today);
  const [saved, setSaved] = useState(false);
  const { error, run } = useAction();
  return <div><MoodPicker value={value} onChange={(score) => { setValue(score); void run(async () => { await call("/moods", "POST", { score }); setSaved(true); router.refresh(); }); }} /><p role="status" className="small mt-3 min-h-5 text-muted">{saved && t("moodSaved")}</p><ErrorNote text={error} /></div>;
}
export function Reminder({ time }: { time: string }) {
  const t = useTranslations("dashboard");
  const [show, setShow] = useState(true);
  return show ? <div role="status" className="mb-6 flex flex-wrap items-center gap-3 rounded-2xl bg-soft4 px-5 py-3"><p className="flex-1">{t("reminder", { time })}</p><button className="btn btn-sm bg-surface" onClick={() => setShow(false)}>{t("later")}</button></div> : null;
}
