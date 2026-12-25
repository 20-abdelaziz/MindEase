import { z } from "zod";
import { api, json } from "@/lib/api";
import { env } from "@/lib/env";
import * as f from "@/lib/fields";
import { sendMail } from "@/lib/mail";

const body = z.strictObject({ name: f.text(60).pipe(z.string().min(1)), email: f.email, message: f.text(4000).pipe(z.string().min(5)) });
/** Goes to the site's own address by email. Nothing is stored in the database. */
export const POST = api({ auth: false, body, limit: ["contact", 5, 3600] }, async ({ body }) => {
  const { CONTACT_EMAIL, MAIL_FROM } = env();
  const to = CONTACT_EMAIL ?? MAIL_FROM.match(/<([^>]+)>/)?.[1] ?? MAIL_FROM;
  await sendMail(to, "MindEase contact form", `From: ${body.name.replace(/\s+/g, " ")} <${body.email}>\n\n${body.message}`, body.email);
  return json({ ok: true }, 201);
});
