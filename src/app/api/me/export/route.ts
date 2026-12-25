import { api } from "@/lib/api";
import { audit } from "@/lib/audit";
import { asUser } from "@/lib/db";
import { listJournal, listMoods, listSessions, openSession } from "@/lib/journey";
import type { PlanBody } from "@/lib/week";
import { loadAudio } from "@/lib/recordings";

export const GET = api({ limit: ["export", 5, 3600] }, async ({ user }) => {
  const sessions = [];
  for (const { id } of await listSessions(user, 10_000)) sessions.push(await openSession(user, id));
  const { files, consents, plans } = await asUser(user.id, async (tx) => ({
    files: await tx.voiceRecording.findMany({ where: { userId: user.id, storageKey: { not: null } } }),
    consents: await tx.consentRecord.findMany({ where: { userId: user.id }, orderBy: { createdAt: "asc" }, select: { kind: true, granted: true, version: true, createdAt: true } }),
    plans: await tx.weekPlan.findMany({ where: { userId: user.id }, orderBy: { week: "asc" } }),
  }));
  const recordings = [];
  for (const r of files) recordings.push({ id: r.id, seconds: r.seconds, createdAt: r.createdAt, wavBase64: (await loadAudio(user.vault, r.storageKey!)).toString("base64") });
  const { userId: _, ...preferences } = user.preferences;
  const data = {
    exportedAt: new Date(), account: { name: user.displayName, email: user.email }, preferences, consents,
    sessions, moods: await listMoods(user, 36_500), journal: await listJournal(user), recordings,
    weekPlans: plans.map((p) => ({ week: p.week, ...user.vault.unlock<PlanBody>(p.bodyEnc, "week-plan") })),
  };
  await audit("account.export", user.id);
  return new Response(JSON.stringify(data, null, 2), {
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "Content-Disposition": 'attachment; filename="mindease-my-data.json"' },
  });
});
