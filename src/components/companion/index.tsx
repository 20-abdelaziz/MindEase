/* eslint-disable @next/next/no-img-element */
import type { CharacterId } from "@/lib/locales";
export type Mood = "idle" | "listening" | "thinking" | "speaking" | "happy" | "caring";
/** `label` names the character for screen readers; leave it out when the name is already beside it. */
export const Companion = ({ id, mood = "idle", greet = false, label = "", className = "" }: { id: CharacterId; mood?: Mood; greet?: boolean; label?: string; className?: string }) => (
  <img src={`/characters/${id}.webp`} alt={label} width={600} height={800} className={`fig object-contain object-bottom ${className}`} data-mood={mood} data-greet={greet || undefined} />
);
/** The face alone, for lists and pickers. */
export const Avatar = ({ id, className = "w-14" }: { id: CharacterId; className?: string }) => (
  <img src={`/characters/${id}-avatar.webp`} alt="" width={256} height={256} className={`aspect-square shrink-0 rounded-full object-cover ${className}`} style={{ background: `var(--${id})` }} />
);
