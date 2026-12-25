import { z } from "zod";
import { api, json } from "@/lib/api";
import { audit } from "@/lib/audit";
import { CONSENTS, setConsent } from "@/lib/consent";
import { asUser } from "@/lib/db";

const body = z.strictObject({ kind: z.enum(CONSENTS), granted: z.boolean() });
export const POST = api({ body, limit: ["consent", 30, 300] }, async ({ body, user }) => {
  await asUser(user.id, async (tx) => {
    await setConsent(tx, user.id, body.kind, body.granted);
    if (body.kind === "audio_storage") await tx.userPreference.update({ where: { userId: user.id }, data: { storeAudio: body.granted } });
  });
  await audit("consent.change", user.id, `${body.kind}:${body.granted ? "yes" : "no"}`);
  return json({ ok: true });
});
