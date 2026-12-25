import { getLocale, getTranslations } from "next-intl/server";
import { Avatar } from "@/components/companion";
import { People } from "@/components/companion/people";
import { Heading } from "@/components/shell/frames";
import { currentUser } from "@/lib/auth";
import { companions } from "@/lib/catalog";
export const generateMetadata = async () => ({ title: (await getTranslations("nav"))("companions") });
export default async function Page() {
  const [t, cast, user] = [await getTranslations("companions"), await companions(await getLocale()), await currentUser()];
  return <><Heading title={t("title")} text={t("text")} /><People cast={cast} ready={Boolean(user?.preferences.onboardedAt)} />
    <section className="mt-16"><h2 className="h1">{t("compare")}</h2><div className="talk mt-6 grid"><p className="me">{t("example")}</p></div><ul className="mt-6 grid gap-5 sm:grid-cols-2">{cast.map((c) => <li key={c.id} className="card flex gap-4"><Avatar id={c.id} /><div><p className="label text-muted">{c.name}</p><p className="mt-1">{c.sample}</p></div></li>)}</ul></section></>;
}
