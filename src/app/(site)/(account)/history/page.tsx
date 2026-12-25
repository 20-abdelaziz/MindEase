import { getLocale, getTranslations } from "next-intl/server";
import { History } from "@/components/shell/history";
import { requireUser } from "@/lib/auth";
import { companions, modes } from "@/lib/catalog";
import { clearAbandoned, listSessions } from "@/lib/journey";
export const generateMetadata = async () => ({ title: (await getTranslations("nav"))("history") });
export default async function Page() {
  const [user, locale] = [await requireUser(), await getLocale()];
  await clearAbandoned(user);
  const names = Object.fromEntries((await companions(locale)).map((c) => [c.id, c.name]));
  const ways = Object.fromEntries((await modes(locale)).map((m) => [m.id, m.name]));
  return <History rows={await listSessions(user)} names={names} ways={ways} keeps={user.preferences.keepHistory} />;
}
