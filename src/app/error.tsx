"use client";
import { useTranslations } from "next-intl";
export default function ErrorPage({ reset }: { reset: () => void }) { const t = useTranslations("missing"); return <main id="main" className="grid min-h-dvh place-content-center gap-4 px-4 text-center"><h1 className="h1">{t("errorTitle")}</h1><p>{t("errorText")}</p><button className="btn btn-primary mx-auto" onClick={reset}>{t("retry")}</button></main>; }
