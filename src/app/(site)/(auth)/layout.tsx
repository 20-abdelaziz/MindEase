import { Companion } from "@/components/companion";
import { Scene } from "@/components/ui/scene";
import { CHARACTER_IDS } from "@/lib/locales";
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="wrap half py-10 sm:py-14">
      <div className="card w-full sm:p-9!">{children}</div>
      <Scene className="flex min-h-full items-end justify-center gap-2 rounded-(--radius-card) px-4 pb-6 pt-24 max-[900px]:hidden">{CHARACTER_IDS.map((id) => <Companion key={id} id={id} greet className="w-1/4 min-w-0" />)}</Scene>
    </div>
  );
}
