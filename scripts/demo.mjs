// Adds one sample account with two finished weeks, so the weekly report can be seen right away.
// Everything goes through the running site, then the dates are moved back. Run it again for a fresh one.
import { randomBytes } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { PrismaClient } from "@prisma/client";
import "./env.mjs";
const site = process.env.APP_URL ?? "http://localhost:3000";
if (!/^http:\/\/localhost(:\d+)?$/.test(site)) { console.error("The sample account is only for a local copy of the site."); process.exit(1); }
const email = "demo@mindease.example";
const password = randomBytes(12).toString("base64url");
const db = new PrismaClient({ datasourceUrl: process.env.DIRECT_DATABASE_URL });
const DAY = 86_400_000;
let cookie = "";
const send = async (path, method, body) => {
  const r = await fetch(`${site}/api${path}`, { method, headers: { origin: site, "content-type": "application/json", cookie }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error(`${path} answered ${r.status}. Is the site running?`);
  const own = r.headers.getSetCookie().find((c) => c.startsWith("mindease="));
  if (own) cookie = own.split(";")[0];
  return r.json();
};
try {
  await db.user.deleteMany({ where: { email } });
  await send("/auth/register", "POST", { name: "Demo", email, password });
  await send("/consents", "POST", { kind: "sensitive_data", granted: true });
  await send("/me", "PATCH", { characterId: "spongebob", modeId: "listening", keepHistory: true, onboarded: true });
  const { id: userId } = await db.user.findUniqueOrThrow({ where: { email } });
  const ago = (days, hour = 0) => new Date(Date.now() - days * DAY - hour * 3_600_000);
  const moods = [[15, 2, ["work"]], [14, 2, ["work", "conflict"]], [13, 3, ["people"]], [11, 2, ["work"]], [10, 3, ["walk"]], [9, 3, []], [8, 2, ["work"]], [7, 4, ["walk", "sleep"]], [6, 3, ["work"]], [5, 4, ["people", "walk"]], [4, 2, ["conflict"]], [3, 4, ["walk"]], [2, 5, ["people", "sleep"]], [0, 4, ["sleep"]]];
  for (const [days, score, factors] of moods) { const { id } = await send("/moods", "POST", { score, factors, note: "" }); await db.moodRecord.update({ where: { id }, data: { createdAt: ago(days) } }); }
  for (const [days, characterId, text, before, after] of [[12, "conan", "I had a stressful day at work", 2, 3], [5, "kim", "Today felt lighter than last week", 3, 4]]) {
    const { id } = await send("/sessions", "POST", { characterId, modeId: "listening", moodBefore: before });
    const r = await fetch(`${site}/api/sessions/${id}/messages`, { method: "POST", headers: { origin: site, "content-type": "application/json", cookie }, body: JSON.stringify({ text }) }); await r.text();
    await send(`/sessions/${id}`, "PATCH", { end: { save: true, moodAfter: after } });
    await db.wellnessSession.update({ where: { id }, data: { startedAt: ago(days, 1), endedAt: ago(days) } });
    await db.message.updateMany({ where: { sessionId: id }, data: { createdAt: ago(days) } });
  }
  const { id } = await send("/journal", "POST", { prompt: "", text: "Sample page: a short walk after lunch helped." });
  await db.journalEntry.update({ where: { id }, data: { createdAt: ago(3) } });
  await db.userPreference.update({ where: { userId }, data: { onboardedAt: ago(15, 1) } });
  mkdirSync(".data", { recursive: true });
  writeFileSync(".data/demo-account.txt", `Sample account for this computer only\n${site}/login\nEmail: ${email}\nPassword: ${password}\n`, { mode: 0o600 });
  console.log("Sample account ready. Its sign-in details are in .data/demo-account.txt");
} catch (e) { console.error(e.message); process.exitCode = 1; } finally { await db.$disconnect(); }
