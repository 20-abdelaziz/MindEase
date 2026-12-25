import { redirect } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { Onboarding } from "@/components/shell/onboarding";
import { requireUser } from "@/lib/auth";
import { companions, modes } from "@/lib/catalog";
import { aiProvider } from "@/lib/env";
import { CHARACTER_IDS } from "@/lib/locales";
export const generateMetadata = async () => ({ title: (await getTranslations("auth"))("register.title") });
export default async function Page({ searchParams }: { searchParams: Promise<{ with?: string }> }) {
  const user = await requireUser({ onboarded: false });
  if (user.preferences.onboardedAt) redirect("/dashboard");
  const locale = await getLocale();
  const wanted = (await searchParams).with;
  return <Onboarding cast={await companions(locale)} modes={await modes(locale)} hasAi={aiProvider() === "claude"} name={user.displayName} first={CHARACTER_IDS.find((c) => c === wanted) ?? "spongebob"} />;
}
