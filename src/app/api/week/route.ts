import { z } from "zod";
import { ApiError, api, json } from "@/lib/api";
import { asUser, type Tx } from "@/lib/db";
import { requireConsent } from "@/lib/journey";
import { MAX_STEPS, STEPS, suggest, type PlanBody } from "@/lib/week";
import { clockOf, planOf, weekFor } from "@/lib/weekly";

/** The latest finished week with its suggestions, and the plan for the week in progress. */
export const GET = api({}, async ({ user }) => {
  const { current } = await clockOf(user);
  const last = current > 0 ? (await weekFor(user, current - 1)).report : null;
  return json({ current, report: last, suggestions: last ? suggest(last) : [], plan: await planOf(user, current) });
});

const step = z.enum(STEPS);
const lock = (tx: Tx, userId: string) => tx.$executeRaw`select pg_advisory_xact_lock(hashtextextended(${userId}, 7))`;

/** Chooses the small steps for the week in progress, once the week before it has ended. */
export const POST = api({ body: z.strictObject({ choices: z.array(step).min(1).max(MAX_STEPS) }), limit: ["week", 60, 3600] }, async ({ body, user }) => {
  const { current } = await clockOf(user);
  if (current < 1) throw new ApiError(409, "week_open");
  const choices = [...new Set(body.choices)];
  await asUser(user.id, async (tx) => {
    await requireConsent(tx, user.id);
    await lock(tx, user.id);
    const where = { userId_week: { userId: user.id, week: current } };
    const old = await tx.weekPlan.findUnique({ where });
    const done = old ? user.vault.unlock<PlanBody>(old.bodyEnc, "week-plan").done : {};
    const bodyEnc = user.vault.lock({ choices, done } satisfies PlanBody, "week-plan");
    await tx.weekPlan.upsert({ where, create: { userId: user.id, week: current, bodyEnc }, update: { bodyEnc } });
  });
  return json({ ok: true });
});

/** Ticks a step for today, or takes the tick back. */
export const PATCH = api({ body: z.strictObject({ step, done: z.boolean() }), limit: ["week-tick", 120, 3600] }, async ({ body, user }) => {
  const { current, today } = await clockOf(user);
  const plan = await asUser(user.id, async (tx) => {
    await lock(tx, user.id);
    const where = { userId_week: { userId: user.id, week: current } };
    const row = await tx.weekPlan.findUnique({ where });
    const plan = row && user.vault.unlock<PlanBody>(row.bodyEnc, "week-plan");
    if (!plan?.choices.includes(body.step)) throw new ApiError(404, "not_found");
    const days = new Set(plan.done[body.step]);
    if (body.done) days.add(today); else days.delete(today);
    plan.done[body.step] = [...days].sort();
    await tx.weekPlan.update({ where, data: { bodyEnc: user.vault.lock(plan, "week-plan") } });
    return plan;
  });
  return json({ plan });
});
