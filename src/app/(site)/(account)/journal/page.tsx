import { getTranslations } from "next-intl/server";
import { Journal } from "@/components/shell/journal";
import { requireUser } from "@/lib/auth";
import { listJournal } from "@/lib/journey";
export const generateMetadata = async () => ({ title: (await getTranslations("nav"))("journal") });
export default async function Page() { return <Journal entries={await listJournal(await requireUser())} />; }
