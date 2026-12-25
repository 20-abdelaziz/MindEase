import { existsSync, readdirSync, readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { Person } from "./person";

it("registers, signs out and signs in with a protected cookie", async () => {
  const p = new Person();
  await p.register();
  await p.fails(409, "cannot_register", "/api/auth/register", "POST", { name: "x", email: p.email, password: p.password });
  await p.ok("/api/auth/logout", "POST");
  await p.fails(401, "signed_out", "/api/me");
  await p.fails(401, "wrong_login", "/api/auth/login", "POST", { email: p.email, password: "not the password" });
  await p.fails(401, "wrong_login", "/api/auth/login", "POST", { email: `nobody-${Date.now()}@mindease.test`, password: "not the password" });
  const r = await p.send("/api/auth/login", "POST", { email: p.email.toUpperCase(), password: p.password });
  expect(await r.json()).toEqual({ ok: true, onboarded: false });
  const cookie = r.headers.getSetCookie().find((c) => c.startsWith("mindease="))!;
  expect(cookie).toMatch(/HttpOnly/i); expect(cookie).toMatch(/SameSite=lax/i);
  expect(await p.ok("/api/me")).toMatchObject({ name: "Test", email: p.email });
});
it("stops guessing after a few tries", async () => {
  const p = new Person();
  await p.register();
  for (let i = 0; i < 8; i++) await p.fails(401, "wrong_login", "/api/auth/login", "POST", { email: p.email, password: "guess" });
  await p.fails(429, "too_many", "/api/auth/login", "POST", { email: p.email, password: p.password });
});
it("resets a forgotten password once, and signs out old devices", async () => {
  const p = new Person();
  await p.register();
  const other = new Person();
  await other.ok("/api/auth/forgot", "POST", { email: `nobody-${Date.now()}@mindease.test` }); // same answer for unknown addresses
  await other.ok("/api/auth/forgot", "POST", { email: p.email });
  const box = ".cache/test-data/outbox";
  let mail = "";
  for (let i = 0; !mail && i < 40; i++) { await new Promise((r) => setTimeout(r, 100)); mail = (existsSync(box) ? readdirSync(box) : []).map((f) => readFileSync(`${box}/${f}`, "utf8")).find((m) => m.includes(p.email)) ?? ""; }
  const token = mail.match(/\/reset#([\w-]+)/)![1];
  await other.fails(400, "bad_link", "/api/auth/reset", "POST", { token: "x".repeat(43), password: "another good one" });
  await other.ok("/api/auth/reset", "POST", { token, password: "another good one" });
  await other.fails(400, "bad_link", "/api/auth/reset", "POST", { token, password: "a third password" });
  await p.fails(401, "signed_out", "/api/me");
  await other.ok("/api/auth/login", "POST", { email: p.email, password: "another good one" });
});
it("changes the password and deletes the account only with the right one", async () => {
  const p = await new Person().join();
  await p.fails(403, "wrong_password", "/api/auth/password", "POST", { current: "nope", next: "a brand new one" });
  await p.ok("/api/auth/password", "POST", { current: p.password, next: "a brand new one" });
  await p.fails(403, "wrong_password", "/api/me", "DELETE", { password: p.password });
  await p.ok("/api/me", "DELETE", { password: "a brand new one" });
  await p.fails(401, "signed_out", "/api/me");
  await p.fails(401, "wrong_login", "/api/auth/login", "POST", { email: p.email, password: "a brand new one" });
});
it("stores nothing sensitive before consent, or after it is withdrawn", async () => {
  const p = new Person();
  await p.register();
  await p.fails(403, "consent_needed", "/api/me", "PATCH", { onboarded: true });
  await p.fails(403, "consent_needed", "/api/moods", "POST", { score: 3 });
  await p.fails(403, "consent_needed", "/api/sessions", "POST", {});
  await p.ok("/api/consents", "POST", { kind: "sensitive_data", granted: true });
  await p.ok("/api/moods", "POST", { score: 3 });
  await p.ok("/api/consents", "POST", { kind: "sensitive_data", granted: false });
  await p.fails(403, "consent_needed", "/api/journal", "POST", { prompt: "", text: "hello" });
});
it("protects pages, sends new people to onboarding and remembers the language", async () => {
  const p = new Person();
  expect((await p.send("/dashboard")).headers.get("location")).toContain("/login");
  await p.ok("/api/display", "POST", { locale: "ar", theme: "dark" });
  const home = await (await p.send("/")).text();
  expect(home).toMatch(/<html lang="ar" dir="rtl" data-theme="dark"/);
  await p.register();
  expect((await p.send("/dashboard")).headers.get("location")).toContain("/onboarding");
});
