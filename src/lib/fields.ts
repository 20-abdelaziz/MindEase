import { z } from "zod";
import { CHARACTER_IDS, LOCALES, LOOKS, MODE_IDS, THEMES } from "./locales";
import { FACTORS } from "./insights";
export const email = z.string().trim().toLowerCase().max(254).pipe(z.email());
export const password = z.string().min(10).max(128);
export const score = z.number().int().min(1).max(5);
export const locale = z.enum(LOCALES);
export const theme = z.enum(THEMES);
export const look = z.enum(LOOKS);
export const characterId = z.enum(CHARACTER_IDS);
export const modeId = z.enum(MODE_IDS);
// Text is stored and shown as text, never as HTML; control characters are removed.
export const text = (max: number) => z.string().max(max).transform((s) => s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "").trim());
export const moodBody = z.strictObject({ score, factors: z.array(z.enum(FACTORS)).max(10).default([]), note: text(2000).default("") });
export const journalBody = z.strictObject({ prompt: text(300).default(""), text: text(20_000).pipe(z.string().min(1)) });
