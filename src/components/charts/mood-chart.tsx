"use client";
import { useLocale, useTranslations } from "next-intl";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { SHORT, showDate } from "@/lib/dates";
/** One series, so the title names it and no legend is needed. The table holds every value for screen readers. */
export function MoodChart({ days, height = 230, table }: { days: { day: string; score: number | null }[]; height?: number; table?: boolean }) {
  const t = useTranslations("mood");
  const w = useTranslations("week");
  const locale = useLocale();
  const date = (d: string) => showDate(`${d}T12:00:00Z`, locale, "UTC", SHORT);
  const word = (n: number) => t(`scale.s${Math.round(n)}` as "scale.s1");
  const rtl = locale === "ar";
  return (
    <figure>
      <div dir="ltr" aria-hidden="true" style={{ height }}>
        <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 480, height }}>
          <LineChart data={days} margin={{ top: 10, right: 14, left: 14, bottom: 0 }} accessibilityLayer={false}>
            <CartesianGrid vertical={false} stroke="var(--line)" />
            <XAxis dataKey="day" reversed={rtl} tickFormatter={(d: string) => (rtl ? `\u2067${date(d)}\u2069` : date(d))} tick={{ fill: "var(--muted)", fontSize: 13 }} tickLine={false} axisLine={false} minTickGap={36} tickMargin={8} />
            <YAxis domain={[1, 5]} ticks={[1, 2, 3, 4, 5]} orientation={rtl ? "right" : "left"} tickFormatter={word} tick={{ fill: "var(--muted)", fontSize: 13 }} tickLine={false} axisLine={false} width={rtl ? 72 : 66} tickMargin={rtl ? 12 : 4} />
            <Tooltip cursor={{ stroke: "var(--field)" }} content={({ active, payload }) => active && payload?.[0]?.payload.score ? <div className="rounded-xl bg-primary px-3 py-2 text-on-primary" dir={rtl ? "rtl" : "ltr"}><div className="small">{date(payload[0].payload.day)}</div><div className="label">{word(payload[0].payload.score)}</div></div> : null} />
            <Line dataKey="score" type="monotone" connectNulls stroke="var(--accent)" strokeWidth={2.5} dot={{ r: days.length > 45 ? 0 : 4, fill: "var(--accent)", stroke: "var(--surface)", strokeWidth: 2 }} activeDot={{ r: 6, fill: "var(--accent)", stroke: "var(--surface)", strokeWidth: 2 }} isAnimationActive={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
      {table ? <details className="mt-3"><summary className="label w-fit rounded-lg py-2">{t("asTable")}</summary><Values /></details> : <div className="sr-only"><Values /></div>}
    </figure>
  );
  function Values() { return <table className="label w-full"><caption className="sr-only">{t("curve")}</caption><thead><tr className="text-start"><th className="py-1 text-start">{t("date")}</th><th className="text-start">{t("moodWord")}</th></tr></thead><tbody>{days.map((d) => <tr key={d.day} className="border-t border-line"><td className="py-1.5">{date(d.day)}</td><td>{d.score === null ? w("gap") : word(d.score)}</td></tr>)}</tbody></table>; }
}
