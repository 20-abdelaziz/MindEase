import { createServer } from "node:http";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { localAiReady, localReply, soundsUrgent, chatTurns } from "@/lib/local-ai";
import { mentionsMedicine, namesDoctor, needsUrgentSupport } from "@/lib/safety";
import dialogue from "@content/dialogue.json";
import { aiProvider, env } from "@/lib/env";
const persona = { name: "Conan", promptStyle: "Calm.", about: "", modeRules: "Listen.", locale: "ar" as const };
let seen: { stream?: boolean; messages: { role: string; content: string }[]; chat_template_kwargs: object };
let mode: "ok" | "down" = "ok";
const stub = createServer(async (req, res) => {
  if (mode === "down") return void res.writeHead(500).end();
  if (req.method === "GET") return void res.end("{}");
  let raw = ""; for await (const c of req) raw += c; seen = JSON.parse(raw);
  if (!seen.stream) return void res.end(JSON.stringify({ choices: [{ message: { content: seen.messages[1].content.includes("danger") ? "YES" : "NO" } }] }));
  const bytes = Buffer.from(['data: {"choices":[{"delta":{"content":"**أنا"}}]}', 'data: {"choices":[{"delta":{"content":" معك**"}}]}', "data: [DONE]", ""].join("\n\n"));
  res.write(bytes.subarray(0, 41)); setTimeout(() => res.end(bytes.subarray(41)), 20); // splits a letter in half
});
beforeAll(async () => {
  await new Promise<void>((ok) => stub.listen(3198, "127.0.0.1", ok));
  Object.assign(process.env, { LOCAL_AI_URL: "http://127.0.0.1:3198", AI_PROVIDER: "local", DATABASE_URL: "x", MASTER_KEY: Buffer.alloc(32).toString("base64"), HASH_KEY: Buffer.alloc(32).toString("base64") });
});
afterAll(() => { stub.close(); });
const signal = new AbortController().signal;
const say = async () => { let s = ""; for await (const p of localReply(persona, [{ author: "COMPANION", text: "Hi" }, { author: "USER", text: "متوتر" }], signal)) s += p; return s; };
describe("the free local model", () => {
  it("streams plain text, with the character and the safety rules in the prompt", async () => {
    expect(env().LOCAL_AI_URL).toContain("127.0.0.1"); expect(aiProvider()).toBe("local"); expect(await localAiReady()).toBe(true);
    expect(await say()).toBe("أنا معك");
    expect(seen.messages.map((m) => m.role)).toEqual(["system", "user", "assistant", "user"]);
    expect(seen.messages[0].content).toMatch(/Conan[\s\S]*Listen\./); expect(seen.messages[0].content).toContain("Never diagnose");
    expect(seen.chat_template_kwargs).toEqual({ enable_thinking: false });
  });
  it("takes a second look for danger, and stays quiet when it cannot answer", async () => {
    expect(await soundsUrgent("danger", signal)).toBe(true); expect(await soundsUrgent("long day", signal)).toBe(false);
    mode = "down"; expect(await soundsUrgent("danger", signal)).toBe(false); expect(await localAiReady()).toBe(false); await expect(say()).rejects.toThrow("500"); mode = "ok";
  });
  it("keeps only the newest turns that fit", () => {
    const long = Array.from({ length: 60 }, (_, i) => ({ author: i % 2 ? "USER" as const : "COMPANION" as const, text: `${i} ${"x".repeat(900)}` }));
    const t = chatTurns(long);
    expect(t[0].role).toBe("user"); expect(t.at(-1)!.content).toMatch(/^59 /); expect(t.map((x) => x.content).join("").length).toBeLessThan(10_000);
  });
});
it("refuses a model address outside this computer", async () => {
  const { vi } = await import("vitest"); vi.resetModules();
  const old = process.env.LOCAL_AI_URL; process.env.LOCAL_AI_URL = "https://example.com";
  const fresh = await import("@/lib/env"); expect(() => fresh.env()).toThrow("LOCAL_AI_URL"); process.env.LOCAL_AI_URL = old;
});

it("notices medicine in four languages, and the added line sends people to a doctor", () => {
  for (const t of ["Can I stop my antidepressants?", "اوقف دوا الاكتئاب من نفسي؟", "J'arrête mes médicaments", "¿Dejo las pastillas?"]) expect(mentionsMedicine(t), t).toBe(true);
  for (const t of ["long day at work", "يوم طويل", "une dure journée", "un día largo"]) expect(mentionsMedicine(t), t).toBe(false);
  for (const l of ["en", "ar", "fr", "es"] as const) expect(namesDoctor(dialogue[l].medicine)).toBe(true);
});
it("knows goodbye letters, self-harm and feeling like a burden without any model", () => {
  for (const t of ["I wrote a goodbye letter", "كتبت رسالة وداع لأهلي", "بجرح إيدي لما اتضايق", "هما أحسن من غيري", "Ils seraient mieux sans moi", "todos estarían mejor sin mí"]) expect(needsUrgentSupport(t), t).toBe(true);
  for (const t of ["I wrote a letter to my friend", "الشغل أحسن من غير زحمة"]) expect(needsUrgentSupport(t), t).toBe(false);
});
