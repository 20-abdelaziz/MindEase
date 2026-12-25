import "server-only";
import { db } from "./db";
/** Totals and the audit trail only. There is no way to reach anyone's content from here. */
export async function adminOverview() {
  const [totals] = await db.$queryRaw<{ users: bigint; sessions: bigint; moods: bigint; recordings: bigint }[]>`select * from admin_totals()`;
  const log = await db.auditLog.findMany({ orderBy: { id: "desc" }, take: 100 });
  return {
    totals: Object.fromEntries(Object.entries(totals).map(([k, v]) => [k, Number(v)])) as Record<"users" | "sessions" | "moods" | "recordings", number>,
    log: log.map((r) => ({ id: Number(r.id), action: r.action, actor: r.actor?.slice(0, 8) ?? null, outcome: r.outcome, at: r.createdAt.toISOString() })),
  };
}
