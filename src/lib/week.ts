import { dayOf, trend, whatLifts, type MoodPoint } from "./insights";

// The weekly report. Weeks run from the day someone joined, so everyone's first report comes
// after seven full days. It counts and compares what they noted, and never judges it clinically.

export const STEPS = ["breathe", "walk", "sleep", "journal", "people", "pause", "news", "create", "ground", "rest"] as const;
export type Step = (typeof STEPS)[number];
export const MAX_STEPS = 3;
export type PlanBody = { choices: Step[]; done: Partial<Record<Step, string[]>> };
export type Reason = "lift" | "heavy" | "work" | "conflict" | "news" | "people" | "tired" | "usual";

const DAY = 86_400_000;
const noon = (day: string) => Date.parse(`${day}T12:00:00Z`);
export const shiftDay = (day: string, by: number) => new Date(noon(day) + by * DAY).toISOString().slice(0, 10);
export function weekOf(joined: Date, now: Date, timeZone: string) {
  const first = dayOf(joined, timeZone);
  const today = dayOf(now, timeZone);
  return { first, today, current: Math.max(0, Math.floor(Math.round((noon(today) - noon(first)) / DAY) / 7)) };
}
export const daysOf = (first: string, week: number) => Array.from({ length: 7 }, (_, i) => shiftDay(first, week * 7 + i));

export type Talk = { at: string; end: string | null; kind: string; before: number | null; after: number | null };
export type Input = { moods: MoodPoint[]; talks: Talk[]; pages: string[] };
export type Report = ReturnType<typeof report>;

const mean = (list: number[]) => (list.length ? list.reduce((a, b) => a + b, 0) / list.length : null);
const round = (n: number | null) => (n === null ? null : Math.round(n * 10) / 10);

/** Moods noted in the diary, plus the ones given when a saved session began and ended. */
export const allPoints = ({ moods, talks }: Pick<Input, "moods" | "talks">): MoodPoint[] => [
  ...moods,
  ...talks.flatMap((t) => [
    ...(t.before ? [{ at: t.at, score: t.before, factors: [] }] : []),
    ...(t.after ? [{ at: t.end ?? t.at, score: t.after, factors: [] }] : []),
  ]),
].sort((a, b) => a.at.localeCompare(b.at));

export function report(input: Input, first: string, week: number, timeZone: string) {
  const days = daysOf(first, week);
  const before = new Set(daysOf(first, week - 1));
  const within = new Set(days);
  const day = (at: string) => dayOf(at, timeZone);
  const points = allPoints(input);
  const mine = points.filter((p) => within.has(day(p.at)));
  const curve = days.map((d) => ({ day: d, score: round(mean(mine.filter((p) => day(p.at) === d).map((p) => p.score))) }));
  const known = curve.filter((d): d is { day: string; score: number } => d.score !== null);
  // Each day counts once, however many times someone noted a mood that day.
  const average = round(mean(known.map((d) => d.score)));
  const past = points.filter((p) => before.has(day(p.at)));
  const pastDays = [...before].flatMap((d) => mean(past.filter((p) => day(p.at) === d).map((p) => p.score)) ?? []);
  const previous = round(mean(pastDays));
  const talks = input.talks.filter((t) => within.has(day(t.at)));
  const pairs = talks.filter((t) => t.before && t.after);
  const noted = input.moods.filter((p) => within.has(day(p.at)));
  const factors = new Map<string, number>();
  for (const f of noted.flatMap((p) => p.factors)) factors.set(f, (factors.get(f) ?? 0) + 1);
  const sorted = [...known].sort((a, b) => b.score - a.score);
  const spread = sorted.length > 1 && sorted[0].score > sorted.at(-1)!.score;
  return {
    week, from: days[0], to: days[6], curve, average, previous,
    change: average !== null && previous !== null ? Math.round((average - previous) * 10) / 10 : null,
    trend: trend(known),
    best: spread ? sorted[0] : null, hardest: spread ? sorted.at(-1)! : null,
    noted: known.length,
    sessions: talks.filter((t) => t.kind === "CONVERSATION").length,
    exercises: talks.filter((t) => t.kind !== "CONVERSATION").length,
    pages: input.pages.filter((at) => within.has(day(at))).length,
    shift: pairs.length ? round(mean(pairs.map((t) => t.after! - t.before!))) : null,
    lifts: whatLifts(noted),
    factors: [...factors].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([factor, count]) => ({ factor, count })),
  };
}

/** A heavy week is one with a low average or several low days. It changes the tone, not a diagnosis. */
export const isHeavy = (r: Report) => r.average !== null && (r.average <= 2.2 || r.curve.filter((d) => d.score !== null && d.score <= 2).length >= 3);

const LIFT: Record<string, Step> = { people: "people", walk: "walk", sleep: "sleep", rest: "rest", creative: "create" };
/** Plain rules: what helped, then what weighed, then things that suit most people. Always five, each with its reason. */
export function suggest(r: Report): { step: Step; reason: Reason }[] {
  const out = new Map<Step, Reason>();
  const add = (step: Step | undefined, reason: Reason) => { if (step && !out.has(step)) out.set(step, reason); };
  const count = (f: string) => r.factors.find((x) => x.factor === f)?.count ?? 0;
  for (const l of r.lifts) add(LIFT[l.factor], "lift");
  if (isHeavy(r)) { add("people", "heavy"); add("ground", "heavy"); }
  if (count("work") + count("study") >= 2) add("pause", "work");
  if (count("conflict") >= 1) add("journal", "conflict");
  if (count("news") >= 1) add("news", "news");
  if (r.noted >= 3 && !count("people")) add("people", "people");
  if (r.noted >= 3 && !count("sleep")) add("sleep", "tired");
  for (const s of ["breathe", "walk", "journal", "create", "rest"] as const) add(s, "usual");
  return [...out].slice(0, 5).map(([step, reason]) => ({ step, reason }));
}
