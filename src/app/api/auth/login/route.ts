import { cookies } from "next/headers";
import { z } from "zod";
import { ApiError, api, json, limit } from "@/lib/api";
import { audit } from "@/lib/audit";
import { checkPassword, startAuthSession } from "@/lib/auth";
import { asUser, db } from "@/lib/db";
import * as f from "@/lib/fields";

const body = z.strictObject({ email: f.email, password: z.string().min(1).max(128) });
export const POST = api({ auth: false, body, limit: ["login", 30, 900] }, async ({ body }) => {
  await limit("login-email", body.email, 8, 900);
  const user = await db.user.findUnique({ where: { email: body.email } });
  if (!(await checkPassword(user?.passwordHash, body.password)) || !user) {
    await audit("account.login", user?.id, "denied");
    throw new ApiError(401, "wrong_login");
  }
  await startAuthSession(user.id);
  const prefs = await asUser(user.id, (tx) => tx.userPreference.findUniqueOrThrow({ where: { userId: user.id } }));
  const jar = await cookies();
  jar.set("locale", prefs.locale, { path: "/", maxAge: 31_536_000, sameSite: "lax" });
  jar.set("theme", prefs.theme, { path: "/", maxAge: 31_536_000, sameSite: "lax" });
  jar.set("look", prefs.look, { path: "/", maxAge: 31_536_000, sameSite: "lax" });
  await audit("account.login", user.id);
  return json({ ok: true, onboarded: Boolean(prefs.onboardedAt) });
});
