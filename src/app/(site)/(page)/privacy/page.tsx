import { Legal } from "@/components/shell/legal";
import { getTranslations } from "next-intl/server";
export const generateMetadata = async () => ({ title: (await getTranslations("privacy"))("title") });
export default function Page() { return <Legal kind="privacy" />; }
