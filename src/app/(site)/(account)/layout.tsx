import { SideNav } from "@/components/shell/menu";
import { requireUser } from "@/lib/auth";
export default async function Layout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  return <div className="wrap account py-8 sm:py-12"><SideNav admin={user.role === "ADMIN"} /><div className="min-w-0">{children}</div></div>;
}
