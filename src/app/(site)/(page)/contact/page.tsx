import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { ContactForm } from "@/components/shell/contact-form";
import { Heading } from "@/components/shell/frames";
export const generateMetadata = async () => ({ title: (await getTranslations("nav"))("contact") });
export default async function Page() {
  const t = await getTranslations("contact");
  return <><Heading title={t("title")} text={t("lead")} /><div className="grid items-start gap-8 md:grid-cols-[1.4fr_1fr]"><ContactForm /><aside className="rounded-(--radius-card) bg-soft3 p-6"><h2 className="h2">{t("nowTitle")}</h2><p className="my-3">{t("nowText")}</p><Link href="/help" className="btn btn-primary">{t("lines")}</Link></aside></div></>;
}
