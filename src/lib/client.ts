"use client";
import { useTranslations } from "next-intl";
import { useCallback, useState } from "react";

export class CallError extends Error { constructor(public code: string) { super(code); } }
export async function call<T = unknown>(path: string, method = "GET", body?: unknown): Promise<T> {
  let r: Response;
  try {
    r = await fetch(`/api${path}`, { method, headers: body === undefined ? {} : { "Content-Type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) });
  } catch { throw new CallError("offline"); }
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new CallError(typeof data.error === "string" ? data.error : "server");
  return data as T;
}
/** Runs an action with a busy flag and a translated error. */
export function useAction() {
  const t = useTranslations("errors");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const run = useCallback(async (work: () => Promise<unknown>) => {
    setBusy(true); setError("");
    try { await work(); return true; }
    catch (e) { const code = e instanceof CallError ? e.code : "server"; setError(t.has(code as "server") ? t(code as "server") : t("server")); return false; }
    finally { setBusy(false); }
  }, [t]);
  return { busy, error, run, setError };
}
