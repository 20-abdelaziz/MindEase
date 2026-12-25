import { getTranslations } from "next-intl/server";
import { Companion } from "@/components/companion";
import { Heading } from "@/components/shell/frames";
import { Scene } from "@/components/ui/scene";
import { CHARACTER_IDS } from "@/lib/locales";
export const generateMetadata = async () => ({ title: (await getTranslations("nav"))("about") });
export default async function Page() {
  const t = await getTranslations("about");
  return <><Heading title={t("title")} text={t("lead")} /><Scene className="flex items-end justify-center gap-[4vw] rounded-(--radius-card) px-4 pb-6 pt-12">{CHARACTER_IDS.map((id) => <Companion key={id} id={id} className="w-1/5 max-w-40" />)}</Scene>
    <div className="mt-12 grid gap-10 md:grid-cols-3">{(["do", "not", "who"] as const).map((k) => <section key={k}><h2 className="h2">{t(`${k}Title`)}</h2><p className="mt-2">{t(k)}</p></section>)}</div></>;
}
