import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { People } from "@/components/companion/people";
import { Heading } from "@/components/shell/frames";
import { currentUser } from "@/lib/auth";
import { companions, modes } from "@/lib/catalog";
export const generateMetadata = async () => ({ title: (await getTranslations("nav"))("sessions") });
export default async function Page() {
  const [t, locale, user] = [await getTranslations("sessions"), await getLocale(), await currentUser()];
  return <><Heading title={t("title")} text={t("lead")} />
    <dl className="rows mb-14">{(await modes(locale)).map((m) => <div key={m.id} className="grid gap-x-6 gap-y-1 sm:grid-cols-[14rem_1fr]"><dt className="h2">{m.name}</dt><dd className="text-muted">{m.about}</dd></div>)}</dl>
    <h2 className="h1 mb-7">{t("choose")}</h2><People cast={await companions(locale)} ready={Boolean(user?.preferences.onboardedAt)} />
    <div className="mt-8 flex flex-wrap items-center gap-4">{user?.preferences.onboardedAt && <Link href="/session" className="btn btn-soft">{t("settle")}</Link>}<p className="text-muted">{t("keep")}</p></div></>;
}
