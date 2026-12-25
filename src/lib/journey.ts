import "server-only";
import type { SessionKind } from "@prisma/client";
import { asUser, type Tx } from "./db";
import type { CurrentUser } from "./auth";
import { ApiError } from "./api";
import { consentsOf } from "./consent";
import type { MoodPoint } from "./insights";
import type { CharacterId, ModeId } from "./locales";
import { removeAudio } from "./recordings";

export type MoodPair = { before: number | null; after: number | null };
export type ChatMessage = {
  id: string; author: "USER" | "COMPANION"; text: string; characterId: CharacterId; modeId: ModeId; at: string;
  voice?: { id: string; seconds: number; hasAudio: boolean };
};

export async function requireConsent(tx: Tx, userId: string) {
  if (!(await consentsOf(tx, userId)).sensitive_data) throw new ApiError(403, "consent_needed");
}

/** Sessions nobody chose to save disappear a day after they were left. */
export async function clearAbandoned(user: CurrentUser) {
  await asUser(user.id, async (tx) => {
    const old = await tx.wellnessSession.findMany({
      where: { userId: user.id, saved: false, startedAt: { lt: new Date(Date.now() - 86_400_000) } },
      select: { id: true, recordings: { select: { storageKey: true } } },
    });
    if (!old.length) return;
    await tx.wellnessSession.deleteMany({ where: { id: { in: old.map((s) => s.id) } } });
    await removeAudio(old.flatMap((s) => s.recordings.map((r) => r.storageKey)));
  });
}

export async function deleteSessions(user: CurrentUser, id?: string) {
  const keys = await asUser(user.id, async (tx) => {
    const where = { userId: user.id, ...(id ? { id } : {}) };
    const files = await tx.voiceRecording.findMany({ where: { userId: user.id, ...(id ? { sessionId: id } : {}) }, select: { storageKey: true } });
    const { count } = await tx.wellnessSession.deleteMany({ where });
    if (id && !count) throw new ApiError(404, "not_found");
    return files.map((f) => f.storageKey);
  });
  await removeAudio(keys);
}

export type HistoryRow = { id: string; kind: SessionKind; locale: string; characterId: CharacterId; modeId: ModeId; startedAt: string; endedAt: string | null; saved: boolean; mood: MoodPair };
export async function listSessions(user: CurrentUser, take = 200): Promise<HistoryRow[]> {
  const rows = await asUser(user.id, (tx) => tx.wellnessSession.findMany({ where: { userId: user.id }, orderBy: { startedAt: "desc" }, take }));
  return rows.map((s) => ({
    id: s.id, kind: s.kind, locale: s.locale, characterId: s.characterId as CharacterId, modeId: s.modeId as ModeId, saved: s.saved,
    startedAt: s.startedAt.toISOString(), endedAt: s.endedAt?.toISOString() ?? null,
    mood: s.moodEnc ? user.vault.unlock<MoodPair>(s.moodEnc, "mood-pair") : { before: null, after: null },
  }));
}

export async function openSession(user: CurrentUser, id: string) {
  const s = await asUser(user.id, (tx) => tx.wellnessSession.findFirst({
    where: { id, userId: user.id },
    include: { messages: { orderBy: { createdAt: "asc" }, include: { recording: true } }, events: { orderBy: { createdAt: "asc" } } },
  }));
  if (!s) return null;
  return {
    id: s.id, kind: s.kind, locale: s.locale, characterId: s.characterId as CharacterId, modeId: s.modeId as ModeId, saved: s.saved,
    startedAt: s.startedAt.toISOString(), endedAt: s.endedAt?.toISOString() ?? null,
    mood: s.moodEnc ? user.vault.unlock<MoodPair>(s.moodEnc, "mood-pair") : { before: null, after: null },
    supportShown: s.events.some((e) => e.type === "SUPPORT_SHOWN"),
    events: s.events.map((e) => ({ type: e.type, detail: e.detail, at: e.createdAt.toISOString() })),
    messages: s.messages.map((m): ChatMessage => ({
      id: m.id, author: m.author, text: user.vault.unlock<string>(m.bodyEnc, "message"),
      characterId: m.characterId as CharacterId, modeId: m.modeId as ModeId, at: m.createdAt.toISOString(),
      ...(m.recording ? { voice: { id: m.recording.id, seconds: m.recording.seconds, hasAudio: Boolean(m.recording.storageKey) } } : {}),
    })),
  };
}
export type OpenSession = NonNullable<Awaited<ReturnType<typeof openSession>>>;

export type MoodEntry = MoodPoint & { id: string; note: string };
export async function listMoods(user: CurrentUser, days = 366): Promise<MoodEntry[]> {
  const rows = await asUser(user.id, (tx) => tx.moodRecord.findMany({
    where: { userId: user.id, createdAt: { gte: new Date(Date.now() - days * 86_400_000) } }, orderBy: { createdAt: "asc" },
  }));
  return rows.map((r) => ({ id: r.id, at: r.createdAt.toISOString(), ...user.vault.unlock<Omit<MoodEntry, "id" | "at">>(r.bodyEnc, "mood") }));
}

export type JournalItem = { id: string; at: string; prompt: string; text: string };
export async function listJournal(user: CurrentUser): Promise<JournalItem[]> {
  const rows = await asUser(user.id, (tx) => tx.journalEntry.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 300 }));
  return rows.map((r) => ({ id: r.id, at: r.createdAt.toISOString(), ...user.vault.unlock<{ prompt: string; text: string }>(r.bodyEnc, "journal") }));
}
