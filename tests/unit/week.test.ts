import { describe, expect, it } from "vitest";
import cast from "@content/characters.json";
import { builtinReply } from "@/lib/builtin";
import { CHARACTER_IDS, LOCALES, type CharacterId } from "@/lib/locales";
import { daysOf, isHeavy, report, suggest, weekOf } from "@/lib/week";

const at = (day: string, hour = 12) => `${day}T${String(hour).padStart(2, "0")}:00:00.000Z`;
const mood = (day: string, score: number, factors: string[] = []) => ({ at: at(day), score, factors });
const empty = { moods: [], talks: [], pages: [] };

describe("weeks", () => {
  it("run seven days from the day someone joined, on their own clock", () => {
    const joined = new Date("2026-12-01T22:30:00Z");
    expect(weekOf(joined, new Date("2026-12-08T12:00:00Z"), "UTC")).toMatchObject({ first: "2026-12-01", current: 1 });
    expect(weekOf(joined, new Date("2026-12-08T12:00:00Z"), "Africa/Cairo")).toMatchObject({ first: "2026-12-02", current: 0 });
    expect(daysOf("2026-12-29", 0).at(-1)).toBe("2027-01-04");
  });
  it("survive a change to summer time", () => {
    const joined = new Date("2027-03-25T12:00:00Z");
    expect(weekOf(joined, new Date("2027-03-31T21:30:00Z"), "Europe/Paris").current).toBe(0);
    expect(weekOf(joined, new Date("2027-04-01T00:30:00Z"), "Europe/Paris").current).toBe(1);
  });
});
describe("the weekly report", () => {
  it("counts each day once and compares with the week before", () => {
    const r = report({ ...empty, moods: [mood("2026-12-01", 2), mood("2026-12-08", 5), mood("2026-12-08", 3), mood("2026-12-09", 2)] }, "2026-12-01", 1, "UTC");
    expect(r).toMatchObject({ average: 3, previous: 2, change: 1, noted: 2, best: { day: "2026-12-08", score: 4 }, hardest: { day: "2026-12-09", score: 2 } });
    expect(r.curve).toHaveLength(7); expect(r.curve[6].score).toBeNull();
  });
  it("includes what sessions, exercises and journal pages show", () => {
    const talks = [{ at: at("2026-12-02"), end: at("2026-12-02", 13), kind: "CONVERSATION", before: 2, after: 4 }, { at: at("2026-12-03"), end: at("2026-12-03"), kind: "BREATHING", before: null, after: 4 }];
    expect(report({ moods: [], talks, pages: [at("2026-12-04"), at("2026-12-20")] }, "2026-12-01", 0, "UTC")).toMatchObject({ sessions: 1, exercises: 1, pages: 1, shift: 2, noted: 2, change: null });
  });
  it("stays calm when nothing was noted, and still offers ideas", () => {
    const r = report(empty, "2026-12-01", 0, "UTC");
    expect(r).toMatchObject({ average: null, best: null, hardest: null, trend: "new" }); expect(isHeavy(r)).toBe(false);
    expect(suggest(r)).toHaveLength(5);
  });
  it("suggests from what the week held, five different steps with a reason", () => {
    const hard = report({ ...empty, moods: [mood("2026-12-01", 1, ["work", "conflict"]), mood("2026-12-02", 2, ["work"]), mood("2026-12-03", 2)] }, "2026-12-01", 0, "UTC");
    expect(isHeavy(hard)).toBe(true);
    expect(suggest(hard)).toEqual([{ step: "people", reason: "heavy" }, { step: "ground", reason: "heavy" }, { step: "pause", reason: "work" }, { step: "journal", reason: "conflict" }, { step: "sleep", reason: "tired" }]);
    expect(new Set(suggest(hard).map((s) => s.step)).size).toBe(5);
  });
});
describe("the four companions", () => {
  const speaker = (id: CharacterId, locale: "en" | "ar" | "fr" | "es") => { const c = cast.find((x) => x.id === id)!.i18n[locale]; return { id, openers: c.openers, style: c.style }; };
  const say = (id: CharacterId, text: string, locale: "en" | "ar" | "fr" | "es" = "en", mode: "listening" | "advice" = "listening") => builtinReply({ text, history: [], locale, mode, speaker: speaker(id, locale) }).text;
  it("are complete in every language", () => {
    expect(cast.map((c) => c.id)).toEqual([...CHARACTER_IDS]);
    for (const c of cast) for (const l of LOCALES) { const x = c.i18n[l]; expect([x.openers.length, x.how.length, x.style.questions.length >= 4, x.style.lines.length, x.style.leads.length]).toEqual([3, 3, true, 3, 2]); expect(Object.values(x.welcome).every(Boolean)).toBe(true); }
  });
  it("answer the same words in four different ways", () => { for (const l of LOCALES) expect(new Set(CHARACTER_IDS.map((id) => say(id, "hmm the day went by", l))).size).toBe(4); });
  it("let the Analyst ask about absolute words, as a question", () => {
    expect(say("conan", "I always ruin things")).toContain("“always”");
    expect(say("conan", "أنا دائمًا بخرب كل حاجة", "ar")).toContain("«دائمًا»");
  });
  it("let the Listener give the words back without advice", () => {
    const r = say("kim", "The rain kept falling today.");
    expect(r).toContain("“The rain kept falling today”"); expect(r).toMatch(/\?$/);
    expect(cast[3].i18n.en.style.leads.some((l) => r.includes(l))).toBe(false);
    expect(say("kim", "I owe him $& and $1")).toContain("$& and $1");
  });
  it("keep every placeholder out of sight", () => { for (const l of LOCALES) for (const id of CHARACTER_IDS) for (const mode of ["listening", "advice"] as const) expect(say(id, "always toujours siempre دائما", l, mode)).not.toMatch(/[{}]/); });
});
