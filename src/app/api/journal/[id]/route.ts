import { ApiError, api, idParam, json } from "@/lib/api";
import { asUser } from "@/lib/db";
import { journalBody } from "@/lib/fields";
export const PUT = api({ body: journalBody, limit: ["journal", 60, 3600] }, async ({ body, user, params }) => {
  const id = idParam(params);
  const { count } = await asUser(user.id, (tx) => tx.journalEntry.updateMany({ where: { id, userId: user.id }, data: { bodyEnc: user.vault.lock(body, "journal") } }));
  if (!count) throw new ApiError(404, "not_found");
  return json({ ok: true });
});
export const DELETE = api({}, async ({ user, params }) => {
  const id = idParam(params);
  const { count } = await asUser(user.id, (tx) => tx.journalEntry.deleteMany({ where: { id, userId: user.id } }));
  if (!count) throw new ApiError(404, "not_found");
  return json({ ok: true });
});
