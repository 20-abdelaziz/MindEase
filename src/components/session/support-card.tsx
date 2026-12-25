"use client";
import Link from "next/link";
import { useLocale, useTimeZone, useTranslations } from "next-intl";
import { helplines } from "@/lib/helplines";
import { Icon } from "../ui/icons";
export function SupportCard() {
  const t = useTranslations("help");
  const locale = useLocale();
  const line = helplines(useTimeZone() ?? "UTC")[0];
  return (
    <aside role="alert" className="rounded-2xl bg-soft3 p-5">
      <h2 className="h3 flex items-center gap-2"><Icon name="help" />{t("cardTitle")}</h2><p className="mt-1">{t("cardText")}</p>
      <div className="mt-4 flex flex-wrap gap-2"><a className="btn btn-primary btn-sm" href={`tel:${line.line.replace(/\s/g, "")}`}><Icon name="phone" size={20} /><span>{line.names[locale]}</span><bdi dir="ltr">{line.line}</bdi></a><Link href="/help" className="btn btn-sm bg-surface">{t("cardMore")}</Link></div>
    </aside>
  );
}
