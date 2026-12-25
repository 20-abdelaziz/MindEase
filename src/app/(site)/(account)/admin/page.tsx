import { notFound } from "next/navigation";
import { getLocale, getTimeZone, getTranslations } from "next-intl/server";
import { Heading } from "@/components/shell/frames";
import { adminOverview } from "@/lib/admin";
import { audit } from "@/lib/audit";
import { currentUser } from "@/lib/auth";
import { STAMP, showDate } from "@/lib/dates";
export default async function Page() {
  const user = await currentUser();
  if (user?.role !== "ADMIN") notFound();
  await audit("admin.view", user.id);
  const [t, locale, tz, { totals, log }] = await Promise.all([getTranslations("admin"), getLocale(), getTimeZone(), adminOverview()]);
  return <><Heading title={t("title")} text={t("text")} /><dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">{(["users", "sessions", "moods", "recordings"] as const).map((k) => <div key={k} className="card"><dt className="label text-muted">{t(k)}</dt><dd className="h1 mt-1">{totals[k]}</dd></div>)}</dl>
    <section className="card mt-6 overflow-x-auto"><h2 className="h2 mb-3">{t("log")}</h2><table className="label w-full min-w-[34rem]"><thead><tr className="text-muted">{(["when", "what", "outcome", "who"] as const).map((k) => <th key={k} className="py-2 text-start font-medium">{t(k)}</th>)}</tr></thead><tbody>{log.map((r) => <tr key={r.id} className="border-t border-line"><td className="py-2">{showDate(r.at, locale, tz, STAMP)}</td><td><bdi dir="ltr">{r.action}</bdi></td><td><bdi dir="ltr">{r.outcome}</bdi></td><td><bdi dir="ltr">{r.actor ?? "-"}</bdi></td></tr>)}</tbody></table></section></>;
}
