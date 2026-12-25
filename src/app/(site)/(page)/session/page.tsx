import { getLocale, getTranslations } from "next-intl/server";
import { Begin } from "@/components/session/begin";
import { requireUser } from "@/lib/auth";
import { companions, modes } from "@/lib/catalog";
import { CHARACTER_IDS, type CharacterId, type ModeId } from "@/lib/locales";
export const generateMetadata = async () => ({ title: (await getTranslations("nav"))("session") });
export default async function Page({ searchParams }: { searchParams: Promise<{ with?: string; now?: string }> }) {
  const [user, locale, q] = [await requireUser(), await getLocale(), await searchParams];
  const who = CHARACTER_IDS.find((c) => c === q.with) ?? (user.preferences.characterId as CharacterId);
  return <Begin cast={await companions(locale)} modes={await modes(locale)} who={who} now={q.now === "1"} mode={user.preferences.modeId as ModeId} />;
}
