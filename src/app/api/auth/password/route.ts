import { z } from "zod";
import { ApiError, api, json } from "@/lib/api";
import { audit } from "@/lib/audit";
import { checkPassword, hashPassword, startAuthSession } from "@/lib/auth";
import { db } from "@/lib/db";
import * as f from "@/lib/fields";

const body = z.strictObject({ current: z.string().min(1).max(128), next: f.password });
export const POST = api({ body, limit: ["password", 6, 900] }, async ({ body, user }) => {
  const { passwordHash } = await db.user.findUniqueOrThrow({ where: { id: user.id }, select: { passwordHash: true } });
  if (!(await checkPassword(passwordHash, body.current))) throw new ApiError(403, "wrong_password");
  const next = await hashPassword(body.next);
  await db.user.updateMany({ where: { id: user.id }, data: { passwordHash: next } });
  await db.authSession.deleteMany({ where: { userId: user.id } }); // signs out every other device
  await startAuthSession(user.id);
  await audit("password.change", user.id);
  return json({ ok: true });
});
