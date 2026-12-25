import type { ReactNode } from "react";
import type { CharacterId } from "@/lib/locales";
export const Hills = ({ className = "hills" }: { className?: string }) => (
  <svg className={className} viewBox="0 0 1400 420" preserveAspectRatio="none" aria-hidden="true"><path d="M0 120C260 10 420 170 700 110s460-90 700 20v290H0Z" fill="var(--hill1)" opacity=".9" /><path d="M0 220c300-90 520 60 800 0s420-40 600 10v190H0Z" fill="var(--hill2)" /><path d="M0 320c260-60 560 30 820-10s400-20 580 10v100H0Z" fill="var(--hill3)" /></svg>
);
/** A companion's own colour behind them, or a quiet sky when nobody is there. */
export function Scene({ companion, children, className = "" }: { companion?: CharacterId; children?: ReactNode; className?: string }) {
  return (
    <div className={`relative isolate overflow-hidden ${className}`} style={{ background: companion ? `var(--${companion})` : "linear-gradient(var(--sky1), var(--sky2) 48%, var(--sky3) 82%)" }}>
      {!companion && <Hills className="absolute inset-x-0 bottom-0 -z-10 h-1/2 w-full" />}{children}
    </div>
  );
}
