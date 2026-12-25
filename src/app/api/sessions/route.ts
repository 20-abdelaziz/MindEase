import { z } from "zod";
import { api, json } from "@/lib/api";
import { audit } from "@/lib/audit";
import { companions } from "@/lib/catalog";
import { asUser } from "@/lib/db";
import * as f from "@/lib/fields";
import { clearAbandoned, deleteSessions, listSessions, requireConsent } from "@/lib/journey";
import type { Locale } from "@/lib/locales";

export const GET = api({}, async ({ user }) => json({ sessions: await listSessions(user) }));

const body = z.strictObject({
  characterId: f.characterId.optional(), modeId: f.modeId.optional(), moodBefore: f.score.nullable().optional(),
  // A finished relaxation activity is reported in one go.
  activity: z.strictObject({ kind: z.enum(["BREATHING", "GROUNDING", "BODY_SCAN", "KIND_WORDS"]), seconds: z.number().int().min(1).max(3600), moodAfter: f.score.nullable() }).optional(),
});
export const POST = api({ body, limit: ["session", 40, 3600] }, async ({ body, user }) => {
  const p = user.preferences;
  if (body.activity && !p.keepHistory) return json({ saved: false });
  await clearAbandoned(user);
  const locale = p.locale as Locale;
  const characterId = body.characterId ?? p.characterId;
  const modeId = body.modeId ?? p.modeId;
  const welcome = (await companions(locale)).find((c) => c.id === characterId)!.welcome[modeId as "listening"];
  const now = Date.now();
  const id = await asUser(user.id, async (tx) => {
    await requireConsent(tx, user.id);
    const a = body.activity;
    const s = await tx.wellnessSession.create({ data: {
      userId: user.id, locale, characterId, modeId, kind: a?.kind ?? "CONVERSATION", saved: p.keepHistory,
      moodEnc: user.vault.lock({ before: body.moodBefore ?? null, after: a?.moodAfter ?? null }, "mood-pair"),
      ...(a ? { startedAt: new Date(now - a.seconds * 1000), endedAt: new Date(now) } : {}),
    } });
    await tx.sessionEvent.create({ data: { sessionId: s.id, userId: user.id, type: "STARTED", detail: `${characterId}/${modeId}` } });
    if (!a) await tx.message.create({ data: { sessionId: s.id, userId: user.id, author: "COMPANION", characterId, modeId, bodyEnc: user.vault.lock(welcome, "message") } });
    return s.id;
  });
  return json({ id, saved: true }, 201);
});

export const DELETE = api({}, async ({ user }) => {
  await deleteSessions(user);
  await audit("session.delete_all", user.id);
  return json({ ok: true });
});
