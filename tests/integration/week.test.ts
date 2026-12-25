import { PrismaClient } from "@prisma/client";
import { afterAll, describe, expect, it } from "vitest";
import { Person } from "./person";
import { SITE } from "./server";
// The owner role can move dates, so a finished week does not take seven real days to test.
const db = new PrismaClient({ datasourceUrl: process.env.DIRECT_DATABASE_URL });
afterAll(() => db.$disconnect());
async function later(p: Person, days: number) {
  const { id } = await p.ok("/api/me");
  await db.userPreference.update({ where: { userId: id }, data: { onboardedAt: new Date(Date.now() - days * 86_400_000) } });
  await db.moodRecord.updateMany({ where: { userId: id }, data: { createdAt: new Date(Date.now() - (days - 1) * 86_400_000) } });
}
describe("the weekly report", () => {
  it("opens after seven days, takes up to three steps and keeps the daily ticks", async () => {
    const p = await new Person().join();
    await p.ok("/api/moods", "POST", { score: 2, factors: ["work"], note: "" });
    expect(await p.ok("/api/week")).toEqual({ current: 0, report: null, suggestions: [], plan: null });
    await p.fails(409, "week_open", "/api/week", "POST", { choices: ["walk"] });
    await later(p, 8);
    const w = await p.ok("/api/week");
    expect(w).toMatchObject({ current: 1, report: { average: 2, noted: 1 }, plan: null }); expect(w.suggestions).toHaveLength(5);
    expect((await p.send("/api/week", "POST", { choices: ["walk", "sleep", "journal", "people"] })).status).toBe(422);
    expect((await p.send("/api/week", "POST", { choices: ["medicine"] })).status).toBe(422);
    await p.ok("/api/week", "POST", { choices: ["walk", "journal"] });
    const { plan } = await p.ok("/api/week", "PATCH", { step: "walk", done: true });
    expect(plan.done.walk).toHaveLength(1);
    expect((await p.ok("/api/week", "PATCH", { step: "walk", done: true })).plan.done.walk).toHaveLength(1);
    await p.fails(404, "not_found", "/api/week", "PATCH", { step: "sleep", done: true });
    await p.ok("/api/week", "POST", { choices: ["walk", "sleep"] });
    expect((await p.ok("/api/week")).plan).toMatchObject({ choices: ["walk", "sleep"], done: plan.done });
    expect((await p.ok("/api/me/export")).weekPlans).toHaveLength(1);
    for (const path of ["/week", "/week?w=0", "/week?w=1", "/week?w=99", "/week?w=x", "/dashboard"]) expect((await p.send(path)).status, path).toBe(200);
  });
  it("is private and stored encrypted", async () => {
    const [a, b] = [await new Person().join(), await new Person().join()];
    await later(a, 8); await later(b, 8);
    await a.ok("/api/week", "POST", { choices: ["create"] });
    expect((await b.ok("/api/week")).plan).toBeNull();
    const row = await db.weekPlan.findFirstOrThrow({ where: { userId: (await a.ok("/api/me")).id } });
    expect(row.bodyEnc).not.toContain("create");
    expect((await new Person().send("/api/week")).status).toBe(401);
    await a.ok("/api/me", "DELETE", { password: a.password });
    expect(await db.weekPlan.count({ where: { id: row.id } })).toBe(0);
  });
});
describe("the website", () => {
  it("serves every public page to guests and keeps member pages behind sign-in", async () => {
    const g = new Person();
    for (const path of ["/", "/about", "/contact", "/companions", "/companions/conan", "/sessions", "/library", "/relax", "/help", "/privacy", "/terms", "/login?with=kim", "/register?with=ben", "/forgot"]) expect((await g.send(path)).status, path).toBe(200);
    for (const path of ["/dashboard", "/week", "/mood", "/journal", "/history", "/settings", "/session"]) expect((await g.send(path)).headers.get("location"), path).toContain("/login");
    expect((await g.send("/companions/luna")).status).toBe(404);
  });
  it("remembers language, appearance and site style with the account", async () => {
    const p = await new Person().join();
    await p.ok("/api/display", "POST", { locale: "ar", theme: "dark", look: "playful" });
    p.cookies.clear();
    await p.ok("/api/auth/login", "POST", { email: p.email, password: p.password });
    expect(await (await p.send("/")).text()).toMatch(/<html[^>]*lang="ar"[^>]*data-theme="dark" data-look="playful"/);
    expect((await p.send("/api/display", "POST", { look: "neon" })).status).toBe(422);
  });
  it("takes a contact message without an account and refuses other origins", async () => {
    const g = new Person();
    await g.ok("/api/contact", "POST", { name: "Guest", email: g.email, message: "Hello there" });
    expect((await g.send("/api/contact", "POST", { name: "G", email: "nope", message: "Hello there" })).status).toBe(422);
    expect((await g.send("/api/contact", "POST", { name: "G", email: g.email, message: "Hello there" }, { origin: "https://evil.example" })).status).toBe(403);
    expect(SITE).toContain("localhost");
  });
});
