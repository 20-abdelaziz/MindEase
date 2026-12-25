import { PrismaClient } from "@prisma/client";
import { afterAll, describe, expect, it } from "vitest";
import { writeWav } from "@/lib/wav";
import { Person } from "./person";
import { SITE } from "./server";
process.loadEnvFile(".env");
const site = new PrismaClient({ datasourceUrl: process.env.DATABASE_URL });
const owner = new PrismaClient({ datasourceUrl: process.env.DIRECT_DATABASE_URL });
afterAll(async () => { await site.$disconnect(); await owner.$disconnect(); });

it("never lets one person reach another's data", async () => {
  const [a, b] = [await new Person().join(), await new Person().join()];
  const s = await a.start();
  const m = (await a.ok("/api/moods", "POST", { score: 1, note: "mine" })).id;
  const j = (await a.ok("/api/journal", "POST", { prompt: "", text: "mine" })).id;
  await b.fails(404, "not_found", `/api/sessions/${s}`);
  await b.fails(404, "not_found", `/api/sessions/${s}/messages`, "POST", { text: "hi" });
  await b.fails(404, "not_found", `/api/sessions/${s}`, "PATCH", { modeId: "advice" });
  await b.fails(404, "not_found", `/api/sessions/${s}`, "PATCH", { end: { save: false, moodAfter: null } });
  for (const path of [`/api/sessions/${s}`, `/api/moods/${m}`, `/api/journal/${j}`]) await b.fails(404, "not_found", path, "DELETE");
  await b.fails(404, "not_found", `/api/journal/${j}`, "PUT", { prompt: "", text: "changed" });
  expect((await b.send(`/session/${s}`)).status).toBe(404);
  expect((await b.send(`/history/${s}`)).status).toBe(404);
  await b.ok("/api/sessions", "DELETE");
  expect((await a.ok("/api/me/export")).sessions).toHaveLength(1);
});
it("stores only ciphertext", async () => {
  const p = await new Person().join();
  const id = await p.start();
  await p.say(id, "a very private sentence");
  const rows = await owner.message.findMany({ where: { sessionId: id } });
  expect(rows).toHaveLength(3);
  for (const r of rows) expect(Buffer.from(r.bodyEnc, "base64").toString("latin1")).not.toContain("private");
});
describe("the database itself", () => {
  it("hides every row from the site's role until one person is named", async () => {
    const p = await new Person().join();
    const id = await p.start();
    expect(await site.message.count()).toBe(0);
    expect(await site.wellnessSession.findUnique({ where: { id } })).toBeNull();
  });
  it("does not let the site's role change roles, tables or the audit log", async () => {
    await expect(site.$executeRawUnsafe(`update "User" set "role" = 'ADMIN'`)).rejects.toThrow(/permission denied/);
    await expect(site.$executeRawUnsafe(`drop table "Message"`)).rejects.toThrow(/owner/);
    await expect(site.$executeRawUnsafe(`delete from "AuditLog"`)).rejects.toThrow(/permission denied/);
  });
});
describe("requests", () => {
  it("are refused from other sites", async () => {
    const p = await new Person().join();
    await p.fails(403, "forbidden", "/api/moods", "POST", { score: 5 }, { origin: "https://evil.example" });
    const r = await fetch(`${SITE}/api/auth/logout`, { method: "POST" });
    expect(r.status).toBe(403);
  });
  it("are checked strictly", async () => {
    const p = await new Person().join();
    for (const body of [{ score: 9 }, { score: 3, extra: 1 }, { score: "3" }]) await p.fails(422, "invalid", "/api/moods", "POST", body);
    await p.fails(422, "invalid", "/api/me", "PATCH", { role: "ADMIN" });
    await p.fails(404, "not_found", `/api/sessions/1'%20or%20'1'='1`);
    await p.fails(413, "too_large", "/api/journal", "POST", { prompt: "", text: "x".repeat(70_000) });
  });
  it("show typed markup as plain text", async () => {
    const p = await new Person().join();
    await p.ok("/api/journal", "POST", { prompt: "", text: "<img src=x onerror=alert(1)>" });
    const html = await (await p.send("/journal")).text();
    expect(html).not.toContain("<img src=x"); expect(html).toContain("&lt;img src=x");
  });
  it("carry security headers", async () => {
    const h = (await fetch(SITE)).headers;
    expect(h.get("content-security-policy")).toMatch(/script-src 'self' 'nonce-[^']+' 'strict-dynamic'/);
    expect(h.get("content-security-policy")).toContain("frame-ancestors 'none'");
    expect([h.get("x-content-type-options"), h.get("referrer-policy")]).toEqual(["nosniff", "no-referrer"]);
  });
});
it("keeps administration away from everyone else, and shows admins no content", async () => {
  const p = await new Person().join();
  await p.fails(404, "not_found", "/api/admin");
  expect((await p.send("/admin")).status).toBe(404);
  await owner.user.update({ where: { email: p.email }, data: { role: "ADMIN" } });
  const o = await p.ok("/api/admin");
  expect(o.totals.users).toBeGreaterThan(0);
  expect(JSON.stringify(o)).not.toContain(p.email);
});
it("refuses broken or silent recordings, and other people's", async () => {
  const [a, b] = [await new Person().join(), await new Person().join()];
  const url = `/api/sessions/${await a.start()}/recordings?language=en&purpose=message`;
  const wav = { "content-type": "audio/wav" };
  await a.fails(422, "bad_audio", url, "POST", new Uint8Array(500), wav);
  await a.fails(422, "no_speech", url, "POST", writeWav(new Float32Array(16_000)), wav);
  await b.fails(404, "not_found", url, "POST", writeWav(new Float32Array(16_000)), wav);
  await a.fails(415, "bad_audio", url, "POST", new Uint8Array(10), { "content-type": "audio/mpeg" });
});
