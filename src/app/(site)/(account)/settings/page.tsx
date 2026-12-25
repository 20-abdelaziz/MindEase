import { getLocale, getTranslations } from "next-intl/server";
import { Settings } from "@/components/shell/settings";
import { requireUser } from "@/lib/auth";
import { companions, modes } from "@/lib/catalog";
import { consentsOf } from "@/lib/consent";
import { asUser } from "@/lib/db";
import { aiProvider } from "@/lib/env";
export const generateMetadata = async () => ({ title: (await getTranslations("nav"))("settings") });
export default async function Page() {
  const [user, locale] = [await requireUser(), await getLocale()];
  const p = user.preferences;
  return <Settings name={user.displayName} email={user.email} prefs={{ characterId: p.characterId, modeId: p.modeId, keepHistory: p.keepHistory, speakReplies: p.speakReplies, reminderTime: p.reminderTime }} consents={await asUser(user.id, (tx) => consentsOf(tx, user.id))} cast={await companions(locale)} modes={await modes(locale)} ai={aiProvider()} />;
}
