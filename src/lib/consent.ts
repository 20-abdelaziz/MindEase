import "server-only";
import type { Tx } from "./db";
export const POLICY_VERSION = "2026-12-24";
export const CONSENTS = ["sensitive_data", "ai_processing", "audio_storage"] as const;
export type Consent = (typeof CONSENTS)[number];

export async function consentsOf(tx: Tx, userId: string): Promise<Record<Consent, boolean>> {
  const rows = await tx.consentRecord.findMany({ where: { userId }, orderBy: { createdAt: "desc" } });
  return Object.fromEntries(CONSENTS.map((k) => [k, rows.find((r) => r.kind === k)?.granted ?? false])) as Record<Consent, boolean>;
}
export async function setConsent(tx: Tx, userId: string, kind: Consent, granted: boolean) {
  const now = await consentsOf(tx, userId);
  if (now[kind] !== granted) await tx.consentRecord.create({ data: { userId, kind, granted, version: POLICY_VERSION } });
}
