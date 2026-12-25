import { api, json } from "@/lib/api";
import { asUser } from "@/lib/db";
import { moodBody } from "@/lib/fields";
import { listMoods, requireConsent } from "@/lib/journey";
export const GET = api({}, async ({ user }) => json({ moods: await listMoods(user) }));
export const POST = api({ body: moodBody, limit: ["mood", 60, 3600] }, async ({ body, user }) => {
  const r = await asUser(user.id, async (tx) => {
    await requireConsent(tx, user.id);
    return tx.moodRecord.create({ data: { userId: user.id, bodyEnc: user.vault.lock(body, "mood") } });
  });
  return json({ id: r.id }, 201);
});
