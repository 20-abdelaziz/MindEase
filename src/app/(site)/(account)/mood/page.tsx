import { getTimeZone, getTranslations } from "next-intl/server";
import { MoodPage } from "@/components/shell/mood-page";
import { requireUser } from "@/lib/auth";
import { byDay, trend, whatLifts } from "@/lib/insights";
import { listMoods } from "@/lib/journey";
export const generateMetadata = async () => ({ title: (await getTranslations("nav"))("mood") });
export default async function Page({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
  const user = await requireUser();
  const chosen = Number((await searchParams).days);
  const days = [7, 30, 90].includes(chosen) ? chosen : 30;
  const moods = await listMoods(user, days);
  const curve = byDay(moods, await getTimeZone());
  return <MoodPage span={days} curve={curve} trend={trend(curve)} lifts={whatLifts(moods)} entries={moods.slice(-40).reverse()} />;
}
