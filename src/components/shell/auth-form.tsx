"use client";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useEffect, useId, useState, type FormEvent } from "react";
import { call, useAction } from "@/lib/client";
import type { CharacterId } from "@/lib/locales";
import { ErrorNote } from "../ui/bits";

export function Field({ label, hint, ...input }: { label: string; hint?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  return <div><label htmlFor={id} className="label mb-1.5 block">{label}</label><input id={id} className="input" aria-describedby={hint ? `${id}h` : undefined} {...input} />{hint && <p id={`${id}h`} className="small mt-1.5 text-muted">{hint}</p>}</div>;
}
/** `who` is the companion someone pressed Start on before signing in; it is carried through to the session. */
export function AuthForm({ kind, who }: { kind: "login" | "register" | "forgot" | "reset"; who?: CharacterId }) {
  const next = who ? `?with=${who}` : "";
  const t = useTranslations("auth");
  const { busy, error, run } = useAction();
  const [done, setDone] = useState(false);
  const [token, setToken] = useState("");
  useEffect(() => { if (kind === "reset") { setToken(location.hash.slice(1)); history.replaceState(null, "", location.pathname); } }, [kind]);
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    void run(async () => {
      if (kind === "register") { await call("/auth/register", "POST", { name: f.name, email: f.email, password: f.password }); location.assign(`/onboarding${next}`); }
      else if (kind === "login") { const r = await call<{ onboarded: boolean }>("/auth/login", "POST", { email: f.email, password: f.password }); location.assign(!r.onboarded ? `/onboarding${next}` : who ? `/session?with=${who}&now=1` : "/dashboard"); }
      else if (kind === "forgot") { await call("/auth/forgot", "POST", { email: f.email }); setDone(true); }
      else { await call("/auth/reset", "POST", { token, password: f.password }); setDone(true); }
    });
  };
  if (done) return <div role="status"><h1 className="h1">{t(`${kind as "forgot"}.doneTitle`)}</h1><p className="mt-3 text-muted">{t(`${kind as "forgot"}.doneText`)}</p><Link href="/login" className="btn btn-primary mt-7">{t("toLogin")}</Link></div>;
  return (
    <>
      <h1 className="h1">{t(`${kind}.title`)}</h1><p className="mt-2 text-muted">{t(`${kind}.text`)}</p>
      <form method="post" onSubmit={submit} className="mt-7 grid gap-5">
        {kind === "register" && <Field label={t("name")} name="name" autoComplete="given-name" required maxLength={60} />}
        {kind !== "reset" && <Field label={t("email")} name="email" type="email" autoComplete="email" required maxLength={254} dir="ltr" />}
        {kind !== "forgot" && <Field label={t(kind === "reset" ? "newPassword" : "password")} name="password" type="password" autoComplete={kind === "login" ? "current-password" : "new-password"} required minLength={kind === "login" ? 1 : 10} maxLength={128} hint={kind === "login" ? undefined : t("passwordHint")} dir="ltr" />}
        {kind === "register" && <label className="flex gap-3"><input type="checkbox" required className="mt-1 size-5 shrink-0 accent-accent" /><span className="label">{t.rich("agree", { terms: (c) => <Link href="/terms" className="link">{c}</Link>, privacy: (c) => <Link href="/privacy" className="link">{c}</Link> })}</span></label>}
        <ErrorNote text={error} />
        <button className="btn btn-primary" disabled={busy}>{t(`${kind}.button`)}</button>
      </form>
      <div className="label mt-6 flex flex-wrap justify-between gap-3">
        {kind === "login" && <><Link href={`/register${next}`} className="link">{t("toRegister")}</Link><Link href="/forgot" className="link">{t("toForgot")}</Link></>}
        {kind !== "login" && <Link href={`/login${next}`} className="link">{t("toLogin")}</Link>}
      </div>
    </>
  );
}
