import Link from "next/link";
import { getTranslations } from "next-intl/server";
import type { Companion as Info } from "@/lib/catalog";
import { Companion } from ".";
import { Start } from "../session/start";
/** The four companions as cards. With `ready` set, each card can also open a conversation. */
export async function People({ cast, ready }: { cast: Info[]; ready?: boolean }) {
  const [t, c] = await Promise.all([getTranslations("home"), getTranslations("companions")]);
  return (
    <ul className="people">{cast.map((p) => <li key={p.id} className="person" style={{ "--who": `var(--${p.id})` } as React.CSSProperties}>
      <Companion id={p.id} className="w-full" />
      <div><h2 className="h2">{p.name}</h2><p className="font-medium">{p.role}</p><p className="mt-1.5">{p.tagline}</p>
        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">{ready !== undefined && <Start who={p.id} ready={ready} className="btn btn-primary btn-sm">{c("begin", { name: p.short })}</Start>}<Link href={`/companions/${p.id}`} className="font-semibold underline underline-offset-4">{t("read")}<span className="sr-only"> {p.name}</span></Link></div></div>
    </li>)}</ul>
  );
}
