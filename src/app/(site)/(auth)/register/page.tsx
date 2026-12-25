import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { AuthForm } from "@/components/shell/auth-form";
import { currentUser } from "@/lib/auth";
import { CHARACTER_IDS } from "@/lib/locales";
export const generateMetadata = async () => ({ title: (await getTranslations("auth"))("register.title") });
export default async function Page({ searchParams }: { searchParams: Promise<{ with?: string }> }) {
  const wanted = (await searchParams).with;
  const who = CHARACTER_IDS.find((c) => c === wanted);
  if (await currentUser()) redirect(who ? `/session?with=${who}&now=1` : "/dashboard");
  return <AuthForm kind="register" who={who} />;
}
