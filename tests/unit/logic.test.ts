import { describe, expect, it } from "vitest";
import dialogue from "@content/dialogue.json";
import { builtinReply, splitAction, topicOf } from "@/lib/builtin";
import { byDay, trend, whatLifts } from "@/lib/insights";
import { helplines } from "@/lib/helplines";
import { mentions, normalise } from "@/lib/text";
import { isSilent, MAX_SECONDS, readWav, SAMPLE_RATE, writeWav } from "@/lib/wav";

describe("companion without AI", () => {
  const base = { history: [], locale: "en" as const, speaker: { id: "ben" as const, openers: ["Hm.", "I see.", "Right."], style: { questions: ["And then?"], lines: ["Sure."], leads: ["Try this."], notice: "" } } };
  it("finds the subject in four languages", () => {
    expect(topicOf("I can't sleep at night", "en")).toBe("sleep");
    expect(topicOf("مش عارف أنام", "ar")).toBe("sleep");
    expect(topicOf("je suis seul", "fr")).toBe("loneliness");
    expect(topicOf("tengo mucha ansiedad", "es")).toBe("anxiety");
  });
  it("answers differently in each mode", () => {
    const say = (mode: "listening" | "advice" | "guided") => builtinReply({ ...base, text: "I am so stressed about work", mode }).text;
    expect(new Set([say("listening"), say("advice"), say("guided")]).size).toBe(3);
  });
  it("walks the guided steps in order, then stops", () => {
    const history: { author: "USER" | "COMPANION"; text: string; modeId: string }[] = [];
    const replies = Array.from({ length: dialogue.en.guided.length + 1 }, () => {
      const r = builtinReply({ ...base, history: [...history], text: "okay then", mode: "guided" }).text;
      history.push({ author: "USER", text: "okay then", modeId: "guided" }, { author: "COMPANION", text: r, modeId: "guided" });
      return r;
    });
    dialogue.en.guided.forEach((g, i) => expect(replies[i]).toContain(splitAction(g).text));
    expect(replies.at(-1)).toBe(splitAction(dialogue.en.guidedDone).text);
  });
  it("removes control tags from what is shown", () => expect(splitAction("Breathe with me. [[BREATHE]]")).toEqual({ text: "Breathe with me.", action: "breathe" }));
});
describe("text matching", () => {
  it("unifies accents and Arabic letters", () => { expect(normalise("Été")).toBe("ete"); expect(normalise("أُحِسُّ")).toBe("احس"); });
  it("matches at word starts only", () => { expect(mentions("a crusade", "sad")).toBe(false); expect(mentions("sadness today", "sad")).toBe(true); });
});
describe("mood insights", () => {
  const p = (at: string, score: number, factors: string[] = []) => ({ at, score, factors });
  it("shows what goes with better days, and needs enough entries", () => {
    expect(whatLifts([p("2026-01-01", 5, ["walk"]), p("2026-01-02", 4, ["walk"]), p("2026-01-03", 2), p("2026-01-04", 3)])).toEqual([{ factor: "walk", change: 2 }]);
    expect(whatLifts([p("2026-01-01", 5, ["walk"]), p("2026-01-02", 1)])).toEqual([]);
  });
  it("groups by the person's own day", () => {
    const late = [p("2026-01-01T23:30:00Z", 4)];
    expect(byDay(late, "UTC")[0].day).toBe("2026-01-01");
    expect(byDay(late, "Africa/Cairo")[0].day).toBe("2026-01-02");
  });
  it("says nothing about a trend too early", () => {
    expect(trend([1, 5].map((score) => ({ score })))).toBe("new");
    expect(trend([1, 2, 4, 5].map((score) => ({ score })))).toBe("up");
    expect(trend([5, 4, 2, 1].map((score) => ({ score })))).toBe("down");
  });
});
describe("recordings", () => {
  it("round-trips audio and refuses anything else", () => {
    const tone = Float32Array.from({ length: SAMPLE_RATE }, (_, i) => Math.sin(i / 10) / 2);
    const back = readWav(writeWav(tone))!;
    expect(back).toHaveLength(SAMPLE_RATE);
    expect(back[500]).toBeCloseTo(tone[500], 3);
    expect(readWav(new Uint8Array(100))).toBeNull();
    expect(readWav(writeWav(new Float32Array(SAMPLE_RATE * (MAX_SECONDS + 2))))).toBeNull();
    expect(isSilent(new Float32Array(100))).toBe(true);
    expect(isSilent(tone)).toBe(false);
  });
});
it("puts the nearest helpline first and keeps the rest", () => {
  expect(helplines("Africa/Cairo")[0].country).toBe("EG");
  expect(helplines("America/Chicago")[0].country).toBe("US");
  expect(helplines("Asia/Tokyo").length).toBe(helplines("Africa/Cairo").length);
});
