import { getTranslations } from "next-intl/server";
import { Relax } from "@/components/activities/relax";
import { Heading } from "@/components/shell/frames";
import { currentUser } from "@/lib/auth";
import type { CharacterId } from "@/lib/locales";
export const generateMetadata = async () => ({ title: (await getTranslations("nav"))("relax") });
export default async function Page() {
  const [t, user] = [await getTranslations("relax"), await currentUser()];
  return <><Heading title={t("title")} text={t("text")} /><Relax companion={(user?.preferences.characterId as CharacterId) ?? "kim"} signedIn={Boolean(user?.preferences.onboardedAt)} keeps={user?.preferences.keepHistory ?? false} /></>;
}
