import { randomBytes, randomInt } from "node:crypto";
import { expect } from "vitest";
import { SITE } from "./server";
/** One visitor with their own cookies and address, so rate limits do not mix between tests. */
export class Person {
  cookies = new Map<string, string>();
  email = `t${randomBytes(6).toString("hex")}@mindease.test`;
  password = randomBytes(12).toString("base64url");
  address = `10.${randomInt(255)}.${randomInt(255)}.${randomInt(255)}`;
  async send(path: string, method = "GET", body?: unknown, headers: Record<string, string> = {}) {
    const raw = body instanceof Uint8Array;
    const r = await fetch(SITE + path, { method, redirect: "manual", body: body === undefined ? undefined : raw ? (body as Uint8Array<ArrayBuffer>) : JSON.stringify(body),
      headers: { ...(method === "GET" ? {} : { origin: SITE }), ...(body !== undefined && !raw ? { "content-type": "application/json" } : {}), cookie: [...this.cookies].map(([k, v]) => `${k}=${v}`).join("; "), "x-forwarded-for": this.address, ...headers } });
    for (const c of r.headers.getSetCookie()) { const [pair] = c.split(";"); const at = pair.indexOf("="); pair.slice(at + 1) ? this.cookies.set(pair.slice(0, at), pair.slice(at + 1)) : this.cookies.delete(pair.slice(0, at)); }
    return r;
  }
  async ok(path: string, method = "GET", body?: unknown) { const r = await this.send(path, method, body); const data = await r.json(); expect(r.status, `${method} ${path} ${JSON.stringify(data)}`).toBeLessThan(300); return data; }
  async fails(status: number, code: string, path: string, method = "GET", body?: unknown, headers?: Record<string, string>) { const r = await this.send(path, method, body, headers); expect([r.status, (await r.json()).error], `${method} ${path}`).toEqual([status, code]); }
  register = () => this.ok("/api/auth/register", "POST", { name: "Test", email: this.email, password: this.password });
  async join({ history = true, ai = false, audio = false } = {}) {
    await this.register();
    for (const [kind, granted] of [["sensitive_data", true], ["ai_processing", ai], ["audio_storage", audio]] as const) await this.ok("/api/consents", "POST", { kind, granted });
    await this.ok("/api/me", "PATCH", { characterId: "kim", modeId: "listening", keepHistory: history, onboarded: true });
    return this;
  }
  start = async (extra = {}) => (await this.ok("/api/sessions", "POST", { characterId: "kim", modeId: "listening", moodBefore: 2, ...extra })).id as string;
  async say(id: string, text: string) {
    const r = await this.send(`/api/sessions/${id}/messages`, "POST", { text });
    expect(r.status).toBe(200);
    const events = (await r.text()).trim().split("\n").map((l) => JSON.parse(l) as { type: string; text?: string; source?: string; action?: string });
    const shown = events.reduce((s, e) => (e.type === "delta" ? s + e.text : e.type === "replace" ? e.text! : s), "");
    return { events, shown, types: events.map((e) => e.type), source: events.at(-1)!.source, action: events.find((e) => e.type === "action")?.action };
  }
}
