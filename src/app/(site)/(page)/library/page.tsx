import { getLocale, getTranslations } from "next-intl/server";
import { LibraryList } from "@/components/shell/library-list";
import { Heading } from "@/components/shell/frames";
import { db } from "@/lib/db";
export const generateMetadata = async () => ({ title: (await getTranslations("nav"))("library") });
export default async function Page() {
  const [t, locale] = await Promise.all([getTranslations("library"), getLocale()]);
  const rows = await db.libraryArticle.findMany({ where: { locale }, orderBy: { topic: { position: "asc" } }, select: { topicSlug: true, title: true, summary: true, keywords: true, minutes: true } });
  return <><Heading title={t("title")} text={t("text")} /><LibraryList topics={rows.map(({ topicSlug, ...r }) => ({ slug: topicSlug, ...r }))} featured={Math.floor(Date.now() / 86_400_000) % rows.length} /></>;
}
