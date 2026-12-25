import "server-only";
import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import nodemailer from "nodemailer";
import { env } from "./env";

/** Sends by SMTP. Without SMTP_URL the email is written to DATA_DIR/outbox for local development. */
export async function sendMail(to: string, subject: string, text: string, replyTo?: string) {
  const { SMTP_URL, MAIL_FROM, DATA_DIR } = env();
  if (SMTP_URL) {
    await nodemailer.createTransport(SMTP_URL).sendMail({ from: MAIL_FROM, to, subject, text, replyTo });
    return;
  }
  const dir = resolve(DATA_DIR, "outbox");
  await mkdir(dir, { recursive: true });
  await writeFile(join(dir, `${Date.now()}-${randomUUID().slice(0, 8)}.txt`), `To: ${to}\n${replyTo ? `Reply-To: ${replyTo}\n` : ""}Subject: ${subject}\n\n${text}\n`, { mode: 0o600 });
}
