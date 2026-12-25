import { ApiError, api, idParam, json } from "@/lib/api";
import { asUser } from "@/lib/db";
export const DELETE = api({}, async ({ user, params }) => {
  const id = idParam(params);
  const { count } = await asUser(user.id, (tx) => tx.moodRecord.deleteMany({ where: { id, userId: user.id } }));
  if (!count) throw new ApiError(404, "not_found");
  return json({ ok: true });
});
