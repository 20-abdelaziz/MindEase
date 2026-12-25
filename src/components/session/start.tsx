"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { call, useAction } from "@/lib/client";
import type { CharacterId } from "@/lib/locales";
import { ErrorNote } from "../ui/bits";
/** Opens a real conversation. Guests sign up first and land in the same conversation afterwards. */
export function Start({ who, ready, children, className = "btn btn-primary" }: { who: CharacterId; ready: boolean; children: ReactNode; className?: string }) {
  const router = useRouter();
  const { busy, error, run } = useAction();
  if (!ready) return <Link href={`/register?with=${who}`} className={className}>{children}</Link>;
  return <><button className={className} disabled={busy} onClick={() => run(async () => { const { id } = await call<{ id: string }>("/sessions", "POST", { characterId: who }); router.push(`/session/${id}`); })}>{children}</button><ErrorNote text={error} /></>;
}
