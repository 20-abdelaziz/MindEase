"use client";
import { useTranslations } from "next-intl";
import type { Companion as CompanionInfo, Mode } from "@/lib/catalog";
import type { CharacterId, ModeId } from "@/lib/locales";
import { Avatar } from "../companion";

export function CompanionChooser({ cast, value, onChange, small }: { cast: CompanionInfo[]; value: CharacterId; onChange: (id: CharacterId) => void; small?: boolean }) {
  const t = useTranslations("common");
  return (
    <div role="radiogroup" aria-label={t("companion")} className={`grid gap-2.5 ${small ? "grid-cols-2 min-[390px]:grid-cols-4" : "sm:grid-cols-2"}`}>
      {cast.map((c) => (
        <label key={c.id} className={`choice flex items-center ${small ? "flex-col gap-1 p-2 text-center" : "gap-3 p-3"}`}>
          <input type="radio" name="companion" className="sr-only" checked={value === c.id} onChange={() => onChange(c.id)} />
          <Avatar id={c.id} className={small ? "w-14" : "w-16"} />
          <span className="min-w-0"><span className={`block ${small ? "small font-semibold" : "h3"}`}>{small ? c.short : c.name}</span>{!small && <span className="small block text-muted">{c.role}</span>}</span>
        </label>
      ))}
    </div>
  );
}
export function ModeChooser({ modes, value, onChange, name = "way" }: { modes: Mode[]; value: ModeId; onChange: (id: ModeId) => void; name?: string }) {
  const t = useTranslations("common");
  return (
    <div role="radiogroup" aria-label={t("mode")} className="grid gap-2.5">
      {modes.map((m) => <label key={m.id} className="choice block p-4"><input type="radio" name={name} className="sr-only" checked={value === m.id} onChange={() => onChange(m.id)} /><span className="h3 block">{m.name}</span><span className="small block text-muted">{m.short}</span></label>)}
    </div>
  );
}
