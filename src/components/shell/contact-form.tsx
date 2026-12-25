"use client";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { call, useAction } from "@/lib/client";
import { ErrorNote } from "../ui/bits";
import { Field } from "./auth-form";
export function ContactForm() {
  const t = useTranslations("contact");
  const { busy, error, run } = useAction();
  const [done, setDone] = useState(false);
  if (done) return <div className="card" role="status"><h2 className="h2">{t("doneTitle")}</h2><p className="mt-2">{t("doneText")}</p><button className="btn btn-soft mt-5" onClick={() => setDone(false)}>{t("another")}</button></div>;
  return (
    <form method="post" className="card grid gap-5" onSubmit={(e) => { e.preventDefault(); const f = Object.fromEntries(new FormData(e.currentTarget)); void run(async () => { await call("/contact", "POST", f); setDone(true); }); }}>
      <Field label={t("name")} name="name" autoComplete="name" required maxLength={60} /><Field label={t("email")} name="email" type="email" autoComplete="email" required maxLength={254} dir="ltr" />
      <label className="label">{t("message")}<textarea name="message" className="input mt-1.5" rows={6} required minLength={5} maxLength={4000} /></label><p className="small text-muted">{t("care")}</p>
      <ErrorNote text={error} /><button className="btn btn-primary w-fit" disabled={busy}>{t("send")}</button>
    </form>
  );
}
