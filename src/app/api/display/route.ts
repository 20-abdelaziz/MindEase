import { cookies } from "next/headers";
import { z } from "zod";
import { api, json } from "@/lib/api";
import { asUser } from "@/lib/db";
import * as f from "@/lib/fields";

// Language and appearance, for guests and members alike.
const body = z.strictObject({ locale: f.locale.optional(), theme: f.theme.optional(), look: f.look.optional() });
export const POST = api({ auth: false, body, limit: ["display", 60, 300] }, async ({ body, user }) => {
  const jar = await cookies();
  for (const [k, v] of Object.entries(body)) if (v) jar.set(k, v, { path: "/", maxAge: 31_536_000, sameSite: "lax" });
  if (user) await asUser(user.id, (tx) => tx.userPreference.update({ where: { userId: user.id }, data: body }));
  return json({ ok: true });
});
