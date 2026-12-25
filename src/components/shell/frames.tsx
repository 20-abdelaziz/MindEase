import Link from "next/link";
import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { Logo } from "../ui/icons";
import { Burger, MainNav, ProfileMenu } from "./menu";
import { RESOURCES } from "@/lib/locales";

export const Brand = () => <Link href="/" className="brand" lang="en" aria-label="MindEase"><Logo /><span>MindEase</span></Link>;

export async function SiteFrame({ children, name }: { children: ReactNode; name: string | null }) {
  const t = await getTranslations("nav");
  const column = (title: string, links: (readonly [string, Parameters<typeof t>[0]])[]) => <nav aria-label={title}><h2 className="h3 mb-2">{title}</h2><ul>{links.map(([h, k]) => <li key={h}><Link href={h} className="inline-block py-1.5 hover:underline">{t(k)}</Link></li>)}</ul></nav>;
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="top"><div className="wrap"><Brand /><MainNav />
        <div className="acts">{!name && <><Link href="/login">{t("signIn")}</Link><Link href="/register">{t("signUp")}</Link></>}<Link href="/companions" className="btn btn-primary btn-sm">{t("start")}</Link><ProfileMenu name={name} /><Burger signedIn={Boolean(name)} /></div>
      </div></header>
      <main id="main" className="flex-1">{children}</main>
      <footer className="mt-16 bg-foot pb-8 pt-14 text-foot-ink"><div className="wrap">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-[1.8fr_1fr_1fr_1fr]"><div><Brand /><p className="mt-4 max-w-[34ch]">{t("motto")}</p></div>
          {column(t("explore"), [["/about", "about"], ["/companions", "companions"], ...RESOURCES])}
          {column(t("account"), name ? [["/dashboard", "overview"], ["/week", "week"], ["/settings", "settings"]] : [["/login", "signIn"], ["/register", "signUp"]])}
          {column(t("support"), [["/help", "help"], ["/contact", "contact"], ["/privacy", "privacy"], ["/terms", "terms"]])}</div>
        <p className="small mt-10 border-t border-current/30 pt-5">{t("footer")}</p>
      </div></footer>
    </div>
  );
}
export const Heading = ({ title, text, children }: { title: string; text?: string; children?: ReactNode }) => (
  <header className="mb-8 flex flex-wrap items-end justify-between gap-4"><div className="max-w-2xl"><h1 className="h1">{title}</h1>{text && <p className="lead mt-3">{text}</p>}</div>{children}</header>
);
