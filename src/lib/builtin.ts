// The built-in companion: a transparent, rule-based alternative used when no AI
// service is configured or when a person has not agreed to outside AI processing.
import dialogue from "@content/dialogue.json";
import type { CharacterId, Locale, ModeId } from "./locales";
import { mentions, normalise } from "./text";

const ORDER = ["panic", "sleep", "loneliness", "exhaustion", "selfesteem", "thoughts", "anxiety", "depression", "regulation", "stress"] as const;
type Topic = (typeof ORDER)[number] | "general";
const THANKS: Record<Locale, RegExp> = { en: /^(thanks|thank you|thx)\b/, ar: /^(شكرا|متشكر|تسلم)/, fr: /^merci\b/, es: /^(muchas )?gracias\b/ };

export function topicOf(text: string, locale: Locale): Topic {
  const t = normalise(text);
  return ORDER.find((k) => dialogue[locale].keywords[k].some((w) => mentions(t, normalise(w)))) ?? "general";
}

type Turn = { author: "USER" | "COMPANION"; text: string; modeId: string };
export type Reply = { text: string; action?: "breathe" | "journal" };

export function splitAction(text: string): Reply {
  const action = /\[\[BREATHE\]\]/.test(text) ? "breathe" : /\[\[JOURNAL\]\]/.test(text) ? "journal" : undefined;
  return { text: text.replace(/\s*\[\[[A-Z]*\]?\]?\s*/g, " ").trim(), action };
}

/** What each companion says in its own way; the texts live in content/characters.json. */
export type Style = { questions: string[]; lines: string[]; leads: string[]; notice: string };
export type Speaker = { id: CharacterId; openers: string[]; style: Style };

// Words that leave no room for exceptions. The Analyst asks about them instead of judging them.
const ABSOLUTE: Record<Locale, RegExp> = {
  en: /(?:^| )(always|never|everyone|everybody|nobody|everything|nothing)(?= |$)/,
  ar: /(?:^| )(دايما|ابدا|الجميع|محدش|كلهم|طول الوقت)(?= |$)/,
  fr: /(?:^| )(toujours|jamais|personne|tout le monde)(?= |$)/,
  es: /(?:^| )(siempre|nunca|jamas|nadie|todo el mundo)(?= |$)/,
};

/** `history` holds everything before the new message. */
export function builtinReply(input: { text: string; history: Turn[]; locale: Locale; mode: ModeId; speaker: Speaker }): Reply {
  const { text, history, locale, mode, speaker: { id, openers, style } } = input;
  const d = dialogue[locale];
  const t = normalise(text);
  const said = history.filter((h) => h.author === "COMPANION").map((h) => h.text);
  const turn = history.filter((h) => h.author === "USER").length;
  const pick = (list: string[], offset = 0) => {
    const rotated = list.map((_, i) => list[(turn + offset + i) % list.length]);
    return rotated.find((line) => !said.some((s) => s.includes(splitAction(line).text))) ?? rotated[0];
  };
  const join = (...parts: string[]): Reply => ({ text: parts.filter(Boolean).join(" ") });
  if (THANKS[locale].test(t) && t.split(" ").length <= 5) return { text: d.thanks };
  if (mode === "guided") {
    const step = history.filter((h) => h.author === "USER" && h.modeId === "guided").length;
    return splitAction(step < d.guided.length ? `${step === 0 ? `${pick(openers)} ` : ""}${d.guided[step]}` : d.guidedDone);
  }
  if (t.length < 3) return { text: d.short };
  const topic = topicOf(text, locale);
  const reflect = said.some((s) => s.includes(d.reflect[topic])) ? "" : d.reflect[topic];
  if (mode === "advice") return join(pick(openers), reflect, pick(style.leads), pick(d.advice[topic]));
  const even = turn % 2 === 0;
  switch (id) {
    case "spongebob": // comfort first, then a choice
      return join(pick(openers), reflect, pick(style.lines), even ? "" : pick(style.questions));
    case "conan": { // facts, assumptions and words worth a second look, always as a question
      const word = t.match(ABSOLUTE[locale])?.[1];
      // Quote the word as it was written, not in its simplified form.
      const written = text.split(/[^\p{L}\p{M}]+/u).find((w) => normalise(w) === word) ?? word;
      const notice = written ? style.notice.replace("{word}", written) : "";
      return join(pick(openers), reflect || pick(style.lines), notice && !said.some((s) => s.includes(notice)) ? notice : pick(style.questions));
    }
    case "ben": // a friend's reaction, both sides, back to you
      return join(pick(openers), even ? reflect : pick(style.lines), pick(style.questions));
    case "kim": { // gives the words back and leaves space
      const words = text.replace(/\s+/g, " ").trim().replace(/[.،,!؛;]+$/, "");
      const echo = even && topic === "general" && words.length <= 90 ? style.notice.replace("{words}", () => words) : "";
      return join(echo || pick(openers), echo ? "" : reflect || pick(style.lines), pick(style.questions));
    }
  }
}
