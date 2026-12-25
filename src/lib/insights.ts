export type MoodPoint = { at: string; score: number; factors: string[] };
export const FACTORS = ["people", "walk", "sleep", "rest", "faith", "creative", "work", "study", "conflict", "news"] as const;

/** Average mood when a factor was logged, minus the average when it was not. Needs two of each. */
export function whatLifts(points: MoodPoint[]) {
  const mean = (list: MoodPoint[]) => list.reduce((s, p) => s + p.score, 0) / list.length;
  return FACTORS.flatMap((factor) => {
    const yes = points.filter((p) => p.factors.includes(factor));
    const no = points.filter((p) => !p.factors.includes(factor));
    return yes.length < 2 || no.length < 2 ? [] : [{ factor, change: Math.round((mean(yes) - mean(no)) * 10) / 10 }];
  }).filter((f) => f.change > 0).sort((a, b) => b.change - a.change).slice(0, 4);
}

export const dayOf = (at: string | Date, timeZone: string) => new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(at));
export function byDay(points: MoodPoint[], timeZone: string) {
  const days = new Map<string, number[]>();
  for (const p of points) days.set(dayOf(p.at, timeZone), [...(days.get(dayOf(p.at, timeZone)) ?? []), p.score]);
  return [...days].map(([day, s]) => ({ day, score: Math.round((s.reduce((a, b) => a + b, 0) / s.length) * 10) / 10 })).sort((a, b) => a.day.localeCompare(b.day));
}
/** Compares the two halves of the period. Fewer than four days is not enough to say anything. */
export function trend(days: { score: number }[]): "up" | "down" | "steady" | "new" {
  if (days.length < 4) return "new";
  const half = Math.floor(days.length / 2);
  const mean = (l: { score: number }[]) => l.reduce((s, d) => s + d.score, 0) / l.length;
  const change = mean(days.slice(-half)) - mean(days.slice(0, half));
  return change > 0.3 ? "up" : change < -0.3 ? "down" : "steady";
}
