import { api, json } from "@/lib/api";
import { audit } from "@/lib/audit";
import { endAuthSession } from "@/lib/auth";
export const POST = api({}, async ({ user }) => {
  await endAuthSession();
  await audit("account.logout", user.id);
  return json({ ok: true });
});
