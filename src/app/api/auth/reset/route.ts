import { z } from "zod";
import { ApiError, api, json } from "@/lib/api";
import { audit } from "@/lib/audit";
import { hashPassword } from "@/lib/auth";
import { db } from "@/lib/db";
import * as f from "@/lib/fields";
import { hashOf } from "@/lib/vault";

const body = z.strictObject({ token: z.string().min(20).max(100), password: f.password });
export const POST = api({ auth: false, body, limit: ["reset", 10, 3600] }, async ({ body }) => {
  const tokenHash = hashOf("reset", body.token);
  const passwordHash = await hashPassword(body.password);
  const userId = await db.$transaction(async (tx) => {
    // Marking it used first makes the link work exactly once, even with two requests at the same moment.
    const { count } = await tx.passwordReset.updateMany({ where: { tokenHash, usedAt: null, expiresAt: { gt: new Date() } }, data: { usedAt: new Date() } });
    if (!count) throw new ApiError(400, "bad_link");
    const { userId } = await tx.passwordReset.findUniqueOrThrow({ where: { tokenHash } });
    await tx.user.updateMany({ where: { id: userId }, data: { passwordHash } });
    await tx.authSession.deleteMany({ where: { userId } });
    return userId;
  });
  await audit("password.reset", userId);
  return json({ ok: true });
});
