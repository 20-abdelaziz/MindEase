import { z } from "zod";
import { ApiError, api, idParam, json } from "@/lib/api";
import { audit } from "@/lib/audit";
import { companions } from "@/lib/catalog";
import { asUser } from "@/lib/db";
import * as f from "@/lib/fields";
import { deleteSessions, openSession, type MoodPair } from "@/lib/journey";
import type { Locale, ModeId } from "@/lib/locales";

export const GET = api({}, async ({ user, params }) => {
  const s = await openSession(user, idParam(params));
  if (!s) throw new ApiError(404, "not_found");
  return json(s);
});

const body = z.strictObject({
  characterId: f.characterId.optional(), modeId: f.modeId.optional(), moodBefore: f.score.optional(),
  end: z.strictObject({ save: z.boolean(), moodAfter: f.score.nullable() }).optional(),
});
/** Changes the companion or the way of helping mid-session, or ends it. The conversation always stays. */
export const PATCH = api({ body, limit: ["session-change", 60, 300] }, async ({ body, user, params }) => {
  const id = idParam(params);
  if (body.end && !body.end.save) {
    await deleteSessions(user, id);
    await audit("session.delete", user.id, "not_saved");
    return json({ saved: false });
  }
  const arrival = await asUser(user.id, async (tx) => {
    const s = await tx.wellnessSession.findFirst({ where: { id, userId: user.id } });
    if (!s) throw new ApiError(404, "not_found");
    if (s.endedAt) throw new ApiError(409, "session_ended");
    const mood = s.moodEnc ? user.vault.unlock<MoodPair>(s.moodEnc, "mood-pair") : { before: null, after: null };
    if (body.moodBefore) mood.before = body.moodBefore;
    if (body.end) mood.after = body.end.moodAfter;
    const characterId = body.characterId ?? s.characterId;
    const modeId = body.modeId ?? s.modeId;
    await tx.wellnessSession.update({ where: { id }, data: {
      characterId, modeId, moodEnc: user.vault.lock(mood, "mood-pair"),
      ...(body.end ? { endedAt: new Date(), saved: true } : {}),
    } });
    const log = (type: "CHARACTER_CHANGED" | "MODE_CHANGED" | "ENDED", detail?: string) => tx.sessionEvent.create({ data: { sessionId: id, userId: user.id, type, detail } });
    if (modeId !== s.modeId) await log("MODE_CHANGED", modeId);
    if (body.end) await log("ENDED");
    if (characterId === s.characterId) return null;
    await log("CHARACTER_CHANGED", characterId);
    const text = (await companions(s.locale as Locale)).find((c) => c.id === characterId)!.welcome[modeId as ModeId];
    const m = await tx.message.create({ data: { sessionId: id, userId: user.id, author: "COMPANION", characterId, modeId, bodyEnc: user.vault.lock(text, "message") } });
    return { id: m.id, author: "COMPANION", text, characterId, modeId, at: m.createdAt.toISOString() };
  });
  return json({ saved: true, message: arrival });
});

export const DELETE = api({}, async ({ user, params }) => {
  await deleteSessions(user, idParam(params));
  await audit("session.delete", user.id);
  return json({ ok: true });
});
