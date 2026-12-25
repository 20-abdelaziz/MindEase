"use client";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { normalise } from "@/lib/text";
import { Icon } from "../ui/icons";
import { Scene } from "../ui/scene";
type Topic = { slug: string; title: string; summary: string; keywords: string; minutes: number };
const TINT = ["bg-soft", "bg-soft2", "bg-soft4", "bg-soft3"];
/** Searching happens in the browser, so what someone looks up never reaches the server or its logs. */
export function LibraryList({ topics, featured }: { topics: Topic[]; featured: number }) {
  const t = useTranslations("library");
  const [q, setQ] = useState("");
  const words = normalise(q).split(" ").filter(Boolean);
  const found = topics.filter((x) => { const all = normalise(`${x.title} ${x.summary} ${x.keywords}`); return words.every((w) => all.includes(w)); });
  const first = words.length ? null : topics[featured];
  return (
    <>
      <label className="relative mb-6 block max-w-xl"><span className="sr-only">{t("search")}</span><Icon name="search" className="pointer-events-none absolute start-4 top-3.5 text-muted" /><input type="search" className="input ps-12" placeholder={t("search")} value={q} onChange={(e) => setQ(e.target.value)} /></label>
      <p role="status" className="sr-only">{words.length > 0 && t("found", { n: found.length })}</p>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {first && <Link href={`/library/${first.slug}`} className="group sm:col-span-2 lg:col-span-3"><Scene className="flex min-h-64 items-end rounded-[20px] p-4"><div className="w-full max-w-xl rounded-2xl bg-surface p-5"><h2 className="h2 group-hover:underline">{first.title}</h2><p className="mt-1">{first.summary}</p><p className="small mt-2 text-muted">{t("minutes", { n: first.minutes })}</p></div></Scene></Link>}
        {found.filter((x) => x !== first).map((x) => <Link key={x.slug} href={`/library/${x.slug}`} className={`group flex min-h-48 flex-col rounded-[20px] p-6 ${TINT[topics.indexOf(x) % 4]}`}><h2 className="h2 group-hover:underline">{x.title}</h2><p className="mt-1.5">{x.summary}</p><p className="small mt-auto pt-4">{t("minutes", { n: x.minutes })}</p></Link>)}
      </div>
      {!found.length && <p className="py-10 text-center text-muted">{t("none")}</p>}
      <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-[20px] bg-soft3 p-6"><p className="max-w-2xl">{t("crisis")}</p><Link href="/help" className="btn btn-primary">{t("crisisLink")}</Link></div>
      <p className="small mt-6 max-w-3xl text-muted">{t("note")}</p>
    </>
  );
}
