import { notFound, redirect } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { ProfileMenu } from "@/components/shell/menu";
import { Chat } from "@/components/session/chat";
import { isId } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { companions, modes } from "@/lib/catalog";
import { consentsOf } from "@/lib/consent";
import { asUser } from "@/lib/db";
import { aiProvider, env } from "@/lib/env";
import { localAiReady } from "@/lib/local-ai";
import { openSession } from "@/lib/journey";
export const generateMetadata = async () => ({ title: (await getTranslations("nav"))("session") });
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const session = isId(id) ? await openSession(user, id) : null;
  if (!session) notFound();
  if (session.endedAt || session.kind !== "CONVERSATION") redirect(`/history/${id}`);
  const locale = await getLocale();
  const consents = await asUser(user.id, (tx) => consentsOf(tx, user.id));
  const provider = aiProvider();
  const claude = provider === "claude";
  const replies = claude && consents.ai_processing ? "claude" : provider === "local" && await localAiReady() ? "local" : "builtin";
  return <Chat session={session} cast={await companions(locale)} modes={await modes(locale)} replies={replies} canConsentAi={claude && !consents.ai_processing}
    speech={env().SPEECH_ENABLED === "true"} storesAudio={consents.audio_storage} keepsHistory={user.preferences.keepHistory} speakReplies={user.preferences.speakReplies} menu={<ProfileMenu name={user.displayName} />} />;
}
