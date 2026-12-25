import { z } from "zod";
import { ApiError, api, json } from "@/lib/api";
import { audit } from "@/lib/audit";
import { checkPassword, endAuthSession } from "@/lib/auth";
import { asUser, db } from "@/lib/db";
import * as f from "@/lib/fields";
import { consentsOf } from "@/lib/consent";
import { removeAudio } from "@/lib/recordings";

export const GET = api({}, async ({ user }) => {
  const { userId: _, ...preferences } = user.preferences;
  return json({ id: user.id, name: user.displayName, email: user.email, preferences });
});

const patch = z.strictObject({
  name: f.text(60).pipe(z.string().min(1)).optional(),
  characterId: f.characterId.optional(), modeId: f.modeId.optional(),
  keepHistory: z.boolean().optional(), speakReplies: z.boolean().optional(),
  reminderTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).nullable().optional(),
  onboarded: z.literal(true).optional(),
});
export const PATCH = api({ body: patch, limit: ["me", 60, 300] }, async ({ body, user }) => {
  const { name, onboarded, ...prefs } = body;
  await asUser(user.id, async (tx) => {
    if (onboarded && !(await consentsOf(tx, user.id)).sensitive_data) throw new ApiError(403, "consent_needed");
    await tx.userPreference.update({ where: { userId: user.id }, data: { ...prefs, ...(onboarded && !user.preferences.onboardedAt ? { onboardedAt: new Date() } : {}) } });
    if (name) await tx.user.updateMany({ where: { id: user.id }, data: { displayName: name } });
  });
  return json({ ok: true });
});

export const DELETE = api({ body: z.strictObject({ password: z.string().min(1).max(128) }), limit: ["delete-account", 6, 900] }, async ({ body, user }) => {
  const { passwordHash } = await db.user.findUniqueOrThrow({ where: { id: user.id }, select: { passwordHash: true } });
  if (!(await checkPassword(passwordHash, body.password))) throw new ApiError(403, "wrong_password");
  const files = await asUser(user.id, async (tx) => {
    const keys = (await tx.voiceRecording.findMany({ where: { userId: user.id }, select: { storageKey: true } })).map((r) => r.storageKey);
    await tx.user.deleteMany({ where: { id: user.id } }); // every other table follows by cascade, and the encryption key goes with it
    return keys;
  });
  await removeAudio(files);
  await endAuthSession();
  await audit("account.delete", user.id);
  return json({ ok: true });
});
