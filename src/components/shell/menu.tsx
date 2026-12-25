"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { applyTheme, LanguageButtons, SignOut } from "./controls";
import { LOOKS, RESOURCES, THEMES, type Look, type Theme } from "@/lib/locales";
import { call } from "@/lib/client";
import { Icon, type IconName } from "../ui/icons";

/** A native disclosure that also closes on Escape, on a click outside and after choosing a link. */
export function Menu({ summary, label, className = "", button, children }: { summary: ReactNode; label?: string; className?: string; button?: boolean; children: ReactNode }) {
  const ref = useRef<HTMLDetailsElement>(null);
  const path = usePathname();
  useEffect(() => { if (ref.current) ref.current.open = false; }, [path]);
  useEffect(() => {
    const away = (e: Event) => { const d = ref.current; if (d?.open && !d.contains(e.target as Node)) d.open = false; };
    const key = (e: KeyboardEvent) => { const d = ref.current; if (e.key === "Escape" && d?.open) { d.open = false; d.querySelector("summary")?.focus(); } };
    document.addEventListener("pointerdown", away); document.addEventListener("focusin", away); document.addEventListener("keydown", key);
    return () => { document.removeEventListener("pointerdown", away); document.removeEventListener("focusin", away); document.removeEventListener("keydown", key); };
  }, []);
  return <details ref={ref} className={`menu ${className}`} onClick={(e) => { if ((e.target as Element).closest("a") && ref.current) ref.current.open = false; }}><summary aria-label={label} className={button ? "btn btn-soft btn-sm" : undefined}>{summary}</summary>{children}</details>;
}
const here = (path: string, href: string) => (href === "/" ? path === "/" : path === href || path.startsWith(`${href}/`));
export function MainNav() {
  const t = useTranslations("nav");
  const path = usePathname();
  // A new page opens at its top, not with its title under the sticky header. Back and forward keep their place.
  const last = useRef(path);
  const back = useRef(false);
  useEffect(() => { const mark = () => { back.current = true; }; addEventListener("popstate", mark); return () => removeEventListener("popstate", mark); }, []);
  useEffect(() => { if (last.current !== path && !back.current && !location.hash) scrollTo(0, 0); last.current = path; back.current = false; }, [path]);
  const link = (href: string, key: "home" | "about" | "companions" | "contact" | "sessions" | "library" | "relax") => <Link key={href} href={href} aria-current={here(path, href) ? "page" : undefined}>{t(key)}</Link>;
  return (
    <nav className="nav" aria-label={t("main")}>
      {link("/", "home")}{link("/about", "about")}{link("/companions", "companions")}
      <Menu summary={t("resources")}><div className="sheet">{RESOURCES.map(([h, k]) => link(h, k))}</div></Menu>
      {link("/contact", "contact")}
    </nav>
  );
}
export function Burger({ signedIn }: { signedIn: boolean }) {
  const t = useTranslations("nav");
  const path = usePathname();
  const items = [["/", "home"], ["/about", "about"], ["/companions", "companions"], ...RESOURCES, ["/contact", "contact"], ["/help", "help"], ...(signedIn ? [["/dashboard", "overview"]] as const : [["/login", "signIn"], ["/register", "signUp"]] as const)] as const;
  return <Menu button className="burger" label={t("menu")} summary={<svg width="22" height="22" viewBox="0 0 22 22" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M3 6h16M3 11h16M3 16h16" /></svg>}><nav className="sheet" aria-label={t("main")}>{items.map(([h, k]) => <Link key={h} href={h} aria-current={here(path, h) ? "page" : undefined}>{t(k)}</Link>)}</nav></Menu>;
}
/** Language, light or dark, and the look of the site. The same controls serve the profile menu and Settings. */
export function Preferences() {
  const t = useTranslations("look");
  const c = useTranslations("common");
  const [theme, setTheme] = useState<Theme>();
  const [look, setLook] = useState<Look>();
  useEffect(() => { const d = document.documentElement.dataset; setTheme(d.theme as Theme); setLook(d.look as Look); }, []);
  return (
    <div className="grid gap-4">
      <LanguageButtons />
      <div className="seg" role="group" aria-label={c("theme.label")}><p className="label mb-1.5">{c("theme.label")}</p><div>{THEMES.map((x) => <button type="button" key={x} aria-pressed={x === theme} onClick={() => { applyTheme(x); setTheme(x); }}>{c(`theme.${x}`)}</button>)}</div></div>
      <div className="seg" role="group" aria-label={t("label")}><p className="label mb-1.5">{t("label")}</p><div>{LOOKS.map((x) => <button type="button" key={x} aria-pressed={x === look} onClick={() => { document.documentElement.dataset.look = x; setLook(x); void call("/display", "POST", { look: x }).catch(() => {}); }}>{t(x)}</button>)}</div></div>
    </div>
  );
}
export function ProfileMenu({ name }: { name: string | null }) {
  const t = useTranslations("nav");
  return (
    <Menu button className="mine" label={t("profile")} summary={<><Icon name="user" /><span>{t("profile")}</span></>}>
      <div className="sheet panel">
        {name ? <Link href="/dashboard" className="rounded-xl bg-soft"><b className="block font-semibold">{name}</b><span className="small">{t("view")}</span></Link> : <><p>{t("guest")}</p><div className="flex flex-wrap gap-2"><Link href="/login" className="btn btn-primary btn-sm">{t("signIn")}</Link><Link href="/register" className="btn btn-line btn-sm">{t("signUp")}</Link></div></>}
        <Preferences />
        {name && <div className="flex flex-wrap justify-between gap-2"><Link href="/settings" className="label inline-flex min-h-11 items-center gap-2 hover:underline"><Icon name="gear" size={20} />{t("settings")}</Link><SignOut className="label inline-flex min-h-11 items-center gap-2 hover:underline" /></div>}
      </div>
    </Menu>
  );
}
const MINE: [href: string, key: "overview" | "week" | "mood" | "journal" | "history" | "settings" | "admin", icon: IconName][] = [
  ["/dashboard", "overview", "home"], ["/week", "week", "chart"], ["/mood", "mood", "mood"], ["/journal", "journal", "pen"], ["/history", "history", "clock"], ["/settings", "settings", "gear"],
];
export function SideNav({ admin }: { admin: boolean }) {
  const t = useTranslations("nav");
  const path = usePathname();
  return <nav className="side" aria-label={t("account")}>{[...MINE, ...(admin ? [["/admin", "admin", "shield"] as const] : [])].map(([href, key, icon]) => <Link key={href} href={href} aria-current={here(path, href) ? "page" : undefined}><Icon name={icon} size={20} />{t(key)}</Link>)}</nav>;
}
