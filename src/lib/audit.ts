import "server-only";
import { db } from "./db";
import { hashOf } from "./vault";

export type AuditAction =
  | "account.register" | "account.login" | "account.logout" | "account.delete" | "account.export"
  | "password.reset_requested" | "password.reset" | "password.change" | "consent.change"
  | "session.delete" | "session.delete_all" | "recording.delete" | "safety.support_shown" | "admin.view";

/** Records what kind of thing happened, never what was said and never who, only a keyed hash. */
export async function audit(action: AuditAction, userId?: string | null, outcome = "ok") {
  try {
    await db.auditLog.create({ data: { action, actor: userId ? hashOf("audit", userId) : null, outcome } });
  } catch {
    console.error("audit write failed", action);
  }
}
