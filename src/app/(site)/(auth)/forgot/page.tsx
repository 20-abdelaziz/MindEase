import { getTranslations } from "next-intl/server";
import { AuthForm } from "@/components/shell/auth-form";

export const generateMetadata = async () => ({ title: (await getTranslations("auth"))("forgot.title") });
export default async function Page() {
  
  return <AuthForm kind="forgot" />;
}
