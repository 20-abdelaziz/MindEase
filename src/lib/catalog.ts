import "server-only";
import { db } from "./db";
import type { Style } from "./builtin";
import type { CharacterId, Locale, ModeId } from "./locales";

export type Companion = {
  id: CharacterId; name: string; short: string; role: string; tagline: string; about: string;
  welcome: Record<ModeId, string>; openers: string[]; farewell: string;
  how: string[]; voiceAbout: string; sample: string; style: Style;
  voice: { pitch: number; rate: number; pick: number };
};
export type Mode = { id: ModeId; name: string; short: string; about: string };

// Shared, public content; kept for five minutes so a re-seed shows up without a restart.
const memory = new Map<string, { at: number; value: Promise<unknown> }>();
function remember<T>(key: string, load: () => Promise<T>): Promise<T> {
  const hit = memory.get(key);
  if (hit && Date.now() - hit.at < 300_000) return hit.value as Promise<T>;
  const value = load();
  memory.set(key, { at: Date.now(), value });
  value.catch(() => memory.delete(key));
  return value;
}

export const companions = (locale: Locale) => remember(`c:${locale}`, async () => {
  const rows = await db.character.findMany({ orderBy: { position: "asc" }, include: { personalities: { where: { locale } } } });
  return rows.map(({ id, voice, personalities: [p] }) => ({
    id, voice, name: p.name, short: p.short, how: p.how, voiceAbout: p.voiceAbout, sample: p.sample, style: p.style, role: p.role, tagline: p.tagline, about: p.about, welcome: p.welcome, openers: p.openers, farewell: p.farewell,
  }) as Companion);
});
export const modes = (locale: Locale) => remember(`m:${locale}`, async () =>
  (await db.supportMode.findMany({ orderBy: { position: "asc" } })).map((m) => ({ id: m.id, ...(m.texts as Record<string, object>)[locale] }) as Mode));
export const promptParts = (characterId: string, modeId: string) => remember(`p:${characterId}:${modeId}`, async () => {
  const [c, m] = await Promise.all([db.character.findUniqueOrThrow({ where: { id: characterId } }), db.supportMode.findUniqueOrThrow({ where: { id: modeId } })]);
  return { promptStyle: c.promptStyle, modeRules: m.promptRules };
});
