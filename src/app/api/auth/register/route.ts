import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { z } from "zod";
import { ApiError, api, json, limit } from "@/lib/api";
import { audit } from "@/lib/audit";
import { hashPassword, startAuthSession } from "@/lib/auth";
import { asUser, db } from "@/lib/db";
import * as f from "@/lib/fields";
import { isLocale } from "@/lib/locales";
import { createDataKey } from "@/lib/vault";

const body = z.strictObject({ name: f.text(60).pipe(z.string().min(1)), email: f.email, password: f.password });
export const POST = api({ auth: false, body, limit: ["register", 10, 3600] }, async ({ body }) => {
  await limit("register-email", body.email, 5, 3600);
  const id = randomUUID();
  const passwordHash = await hashPassword(body.password);
  // Written by hand because the site's database role may not even mention the "role" column.
  const added = await db.$executeRaw`
    insert into "User" ("id", "email", "displayName", "passwordHash", "dataKey")
    values (${id}::uuid, ${body.email}, ${body.name}, ${passwordHash}, ${createDataKey(id)}) on conflict do nothing`;
  if (!added) throw new ApiError(409, "cannot_register");
  const saved = (await cookies()).get("locale")?.value;
  await asUser(id, (tx) => tx.userPreference.create({ data: { userId: id, locale: isLocale(saved) ? saved : "en" } }));
  await startAuthSession(id);
  await audit("account.register", id);
  return json({ ok: true }, 201);
});
