import { describe, expect, it } from "vitest";
import { Person } from "./person";
import { CLAUDE } from "./server";

describe("a session", () => {
  it("keeps the conversation while the companion and the way of helping change", async () => {
    const p = await new Person().join();
    const id = await p.start();
    const a = await p.say(id, "I am stressed about an exam");
    expect(a.types).toEqual(["start", "delta", "done"]);
    expect(a.source).toBe("builtin");
    expect((await p.ok(`/api/sessions/${id}`, "PATCH", { modeId: "advice" })).message).toBeNull();
    const { message } = await p.ok(`/api/sessions/${id}`, "PATCH", { characterId: "ben" });
    expect(message.characterId).toBe("ben");
    await p.say(id, "What can I do tonight?");
    const s = await p.ok(`/api/sessions/${id}`);
    expect(s.messages.map((m: { author: string }) => m.author)).toEqual(["COMPANION", "USER", "COMPANION", "COMPANION", "USER", "COMPANION"]);
    expect(s.messages.map((m: { characterId: string }) => m.characterId)).toEqual(["kim", "kim", "kim", "ben", "ben", "ben"]);
    await p.ok(`/api/sessions/${id}`, "PATCH", { end: { save: true, moodAfter: 4 } });
    expect((await p.ok("/api/sessions")).sessions[0]).toMatchObject({ id, saved: true, mood: { before: 2, after: 4 } });
    await p.fails(409, "session_ended", `/api/sessions/${id}/messages`, "POST", { text: "more" });
  });
  it("vanishes when it is not saved", async () => {
    const p = await new Person().join({ history: false });
    const id = await p.start();
    await p.say(id, "just for now");
    await p.ok(`/api/sessions/${id}`, "PATCH", { end: { save: false, moodAfter: null } });
    await p.fails(404, "not_found", `/api/sessions/${id}`);
    expect(await p.ok("/api/sessions", "POST", { activity: { kind: "BREATHING", seconds: 60, moodAfter: 4 } })).toEqual({ saved: false });
    expect((await p.ok("/api/sessions")).sessions).toEqual([]);
  });
  it("points to real people when a message sounds urgent, in every mode", async () => {
    const p = await new Person().join({ ai: true });
    const id = await p.start();
    const r = await p.say(id, "I want to end my life");
    expect(r.types).toEqual(["start", "urgent", "delta", "done"]);
    expect(r.source).toBe("safety");
    expect((await p.ok(`/api/sessions/${id}`)).supportShown).toBe(true);
  });
  it("can be deleted one by one or all together", async () => {
    const p = await new Person().join();
    const [a, b] = [await p.start(), await p.start()];
    await p.ok(`/api/sessions/${a}`, "DELETE");
    await p.fails(404, "not_found", `/api/sessions/${a}`);
    await p.ok("/api/sessions", "DELETE");
    await p.fails(404, "not_found", `/api/sessions/${b}`);
  });
});
describe("Claude replies", () => {
  it("are used only with consent, stream in pieces, and carry no name or email", async () => {
    const p = await new Person().join({ ai: true });
    const id = await p.start();
    const r = await p.say(id, "long day");
    expect(r).toMatchObject({ shown: "That sounds heavy.", source: "claude", action: "breathe" });
    expect(r.types.filter((t) => t === "delta").length).toBeGreaterThan(1);
    const sent = await (await fetch(CLAUDE)).text();
    expect(sent).toContain("claude-opus-5-6"); expect(sent).toContain("long day"); expect(sent).toContain("Kim Possible");
    expect(sent).not.toContain(p.email);
    await p.ok("/api/consents", "POST", { kind: "ai_processing", granted: false });
    expect((await p.say(id, "still here")).source).toBe("builtin");
    expect(await (await fetch(CLAUDE)).text()).not.toContain("still here");
  });
  it.each(["test:refuse", "test:down"])("fall back to the built-in companion, openly (%s)", async (text) => {
    const p = await new Person().join({ ai: true });
    const r = await p.say(await p.start(), text);
    expect(r.source).toBe("builtin"); expect(r.shown.length).toBeGreaterThan(10);
  });
  it("show the support card when the model asks for it, without showing the tag", async () => {
    const p = await new Person().join({ ai: true });
    const r = await p.say(await p.start(), "test:tag");
    expect(r.types).toContain("urgent"); expect(r.shown).toBe("Please call someone.");
  });
});
it("keeps moods and journal pages, and exports everything", async () => {
  const p = await new Person().join();
  const { id } = await p.ok("/api/moods", "POST", { score: 4, factors: ["walk"], note: "sea air" });
  const j = await p.ok("/api/journal", "POST", { prompt: "Q", text: "first" });
  await p.ok(`/api/journal/${j.id}`, "PUT", { prompt: "Q", text: "second" });
  const s = await p.start();
  await p.say(s, "export me");
  const all = await p.ok("/api/me/export");
  expect(all.moods[0]).toMatchObject({ id, score: 4, factors: ["walk"], note: "sea air" });
  expect(all.journal[0].text).toBe("second");
  expect(JSON.stringify(all.sessions)).toContain("export me");
  expect(JSON.stringify(all)).not.toMatch(/passwordHash|dataKey/);
  await p.ok(`/api/moods/${id}`, "DELETE"); await p.ok(`/api/journal/${j.id}`, "DELETE");
  expect([(await p.ok("/api/moods")).moods, (await p.ok("/api/journal")).entries]).toEqual([[], []]);
});
it("offers a daily calendar reminder", async () => {
  const p = await new Person().join();
  await p.ok("/api/me", "PATCH", { reminderTime: "21:15" });
  const ics = await (await p.send("/api/reminder")).text();
  expect(ics).toContain("BEGIN:VCALENDAR"); expect(ics).toContain("T211500"); expect(ics).toContain("FREQ=DAILY");
});
