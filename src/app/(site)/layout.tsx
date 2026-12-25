import { SiteFrame } from "@/components/shell/frames";
import { currentUser } from "@/lib/auth";
export default async function Layout({ children }: { children: React.ReactNode }) { return <SiteFrame name={(await currentUser())?.displayName ?? null}>{children}</SiteFrame>; }
