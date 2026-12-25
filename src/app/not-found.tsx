import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Companion } from "@/components/companion";
import { Scene } from "@/components/ui/scene";
export default async function NotFound() { const t = await getTranslations("missing"); return <main id="main"><Scene companion="conan" className="flex min-h-dvh flex-col items-center px-4 pt-[12vh] text-center"><h1 className="h1">{t("title")}</h1><p className="mt-2">{t("text")}</p><Link href="/" className="btn btn-primary mt-6">{t("home")}</Link><Companion id="conan" mood="thinking" className="mt-auto w-56" /></Scene></main>; }
