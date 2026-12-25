import "server-only";
import { getTimeZone } from "next-intl/server";
import type { CurrentUser } from "./auth";
import { asUser } from "./db";
import { listMoods, type MoodPair } from "./journey";
import { report, weekOf, type Input, type PlanBody } from "./week";

export const clockOf = async (user: CurrentUser) => weekOf(user.preferences.onboardedAt ?? new Date(), new Date(), await getTimeZone());

export async function planOf(user: CurrentUser, week: number): Promise<PlanBody | null> {
  const row = await asUser(user.id, (tx) => tx.weekPlan.findUnique({ where: { userId_week: { userId: user.id, week } } }));
  return row && user.vault.unlock<PlanBody>(row.bodyEnc, "week-plan");
}

/** Everything one week's page needs. Sessions that were not saved are already gone, so they are not counted. */
export async function weekFor(user: CurrentUser, wanted?: number) {
  const clock = await clockOf(user);
  const week = wanted !== undefined && Number.isInteger(wanted) && wanted >= 0 && wanted <= clock.current ? wanted : clock.current;
  const since = new Date(Date.now() - ((clock.current - week + 2) * 7 + 2) * 86_400_000);
  const [moods, rows] = await Promise.all([
    listMoods(user, Math.ceil((Date.now() - since.getTime()) / 86_400_000)),
    asUser(user.id, async (tx) => ({
      talks: await tx.wellnessSession.findMany({ where: { userId: user.id, startedAt: { gte: since } }, select: { startedAt: true, endedAt: true, kind: true, moodEnc: true } }),
      pages: await tx.journalEntry.findMany({ where: { userId: user.id, createdAt: { gte: since } }, select: { createdAt: true } }),
    })),
  ]);
  const input: Input = {
    moods, pages: rows.pages.map((p) => p.createdAt.toISOString()),
    talks: rows.talks.map((s) => ({
      at: s.startedAt.toISOString(), end: s.endedAt?.toISOString() ?? null, kind: s.kind,
      ...(s.moodEnc ? user.vault.unlock<MoodPair>(s.moodEnc, "mood-pair") : { before: null, after: null }),
    })),
  };
  return { clock, week, report: report(input, clock.first, week, await getTimeZone()), plan: await planOf(user, week), nextPlan: week < clock.current ? await planOf(user, week + 1) : null };
}
