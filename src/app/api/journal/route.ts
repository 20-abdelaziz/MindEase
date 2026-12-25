import { api, json } from "@/lib/api";
import { asUser } from "@/lib/db";
import { journalBody } from "@/lib/fields";
import { listJournal, requireConsent } from "@/lib/journey";
export const GET = api({}, async ({ user }) => json({ entries: await listJournal(user) }));
export const POST = api({ body: journalBody, limit: ["journal", 60, 3600] }, async ({ body, user }) => {
  const r = await asUser(user.id, async (tx) => {
    await requireConsent(tx, user.id);
    return tx.journalEntry.create({ data: { userId: user.id, bodyEnc: user.vault.lock(body, "journal") } });
  });
  return json({ id: r.id }, 201);
});
