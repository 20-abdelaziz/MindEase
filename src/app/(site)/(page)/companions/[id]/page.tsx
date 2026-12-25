import Link from "next/link";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { Companion } from "@/components/companion";
import { Hear } from "@/components/session/hear";
import { Start } from "@/components/session/start";
import { Icon } from "@/components/ui/icons";
import { Scene } from "@/components/ui/scene";
import { currentUser } from "@/lib/auth";
import { companions } from "@/lib/catalog";
type Params = { params: Promise<{ id: string }> };
const find = async (id: string) => (await companions(await getLocale())).find((x) => x.id === id);
export const generateMetadata = async ({ params }: Params) => ({ title: (await find((await params).id))?.name });
export default async function Page({ params }: Params) {
  const [t, c, user] = [await getTranslations("companions"), await find((await params).id), await currentUser()];
  if (!c) notFound();
  return (
    <div className="half">
      <Scene companion={c.id} className="flex items-end justify-center rounded-(--radius-card) px-6 pt-10 min-[901px]:sticky min-[901px]:top-24"><Companion id={c.id} greet label={c.name} className="w-[min(330px,80%)]" /></Scene>
      <div><Link href="/companions" className="label inline-flex min-h-11 items-center gap-2 text-muted hover:text-ink"><Icon name="back" size={20} />{t("back")}</Link>
        <h1 className="h1 mt-2">{c.name}</h1><p className="h3 mt-1 text-muted">{c.role}</p><p className="mt-4 text-lg">{c.about}</p>
        <ul className="mt-5 grid gap-3">{c.how.map((h) => <li key={h} className="flex gap-3"><Icon name="check" className="mt-0.5 text-accent" />{h}</li>)}</ul>
        <h2 className="h2 mt-8">{t("voice")}</h2><p className="mb-3 mt-1">{c.voiceAbout}</p><Hear companion={c} />
        <h2 className="h2 mt-8">{t("talkTitle")}</h2><div className="talk mt-4 grid gap-4"><p className="quote">{c.welcome.listening}</p><p className="me">{t("example")}</p><p className="quote">{c.sample}</p></div>
        <div className="mt-9"><Start who={c.id} ready={Boolean(user?.preferences.onboardedAt)}>{t("begin", { name: c.name })}</Start></div></div>
    </div>
  );
}
