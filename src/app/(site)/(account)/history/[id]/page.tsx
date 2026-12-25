import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { PastSession } from "@/components/session/past";
import { isId } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { companions, modes } from "@/lib/catalog";
import { openSession } from "@/lib/journey";
export const generateMetadata = async () => ({ title: (await getTranslations("nav"))("history") });
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const session = isId(id) ? await openSession(user, id) : null;
  if (!session) notFound();
  const locale = await getLocale();
  return <PastSession session={session} cast={await companions(locale)} modes={await modes(locale)} />;
}
