import { getTranslations } from "next-intl/server";
import { z } from "zod";
import { api, json, limit } from "@/lib/api";
import { audit } from "@/lib/audit";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import * as f from "@/lib/fields";
import { sendMail } from "@/lib/mail";
import { hashOf, newToken } from "@/lib/vault";

const body = z.strictObject({ email: f.email });
export const POST = api({ auth: false, body, limit: ["forgot", 10, 3600] }, async ({ body }) => {
  await limit("forgot-email", body.email, 3, 3600);
  const t = await getTranslations("mail");
  const user = await db.user.findUnique({ where: { email: body.email }, select: { id: true, email: true } });
  if (user) {
    const token = newToken();
    await db.passwordReset.deleteMany({ where: { userId: user.id } });
    await db.passwordReset.create({ data: { tokenHash: hashOf("reset", token), userId: user.id, expiresAt: new Date(Date.now() + 30 * 60_000) } });
    // The token sits after "#", so browsers never send it to servers, logs or other sites.
    const link = `${new URL(env().APP_URL).origin}/reset#${token}`;
    // Not awaited: waiting would reveal by timing that the account exists.
    sendMail(user.email, t("resetSubject"), t("resetBody", { link })).catch(() => console.error("reset email could not be sent"));
    await audit("password.reset_requested", user.id);
  }
  return json({ ok: true });
});
