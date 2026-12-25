"use client";
import { useTranslations } from "next-intl";
import { useEffect, useId, useRef, type ReactNode } from "react";
import { Face, Icon } from "./icons";

export const ErrorNote = ({ text }: { text: string }) => <div role="alert" className={text ? "label rounded-xl bg-soft3 px-4 py-3 text-danger" : "sr-only"}>{text}</div>;

export function Dialog({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  const t = useTranslations("common");
  useEffect(() => { const d = ref.current; if (open && !d?.open) d?.showModal(); if (!open && d?.open) d.close(); }, [open]);
  return (
    <dialog ref={ref} onClose={onClose} aria-labelledby={id} onClick={(e) => e.target === ref.current && onClose()} className="max-h-[90dvh] w-[min(92vw,34rem)] rounded-3xl bg-surface p-0 text-ink">
      <div className="p-6 sm:p-8">
        <div className="mb-4 flex items-start justify-between gap-4"><h2 id={id} className="h2">{title}</h2><button className="icon-btn -me-2 -mt-1" onClick={onClose} aria-label={t("close")}><Icon name="close" /></button></div>
        {open && children}
      </div>
    </dialog>
  );
}

/** Radio group underneath, so arrow keys and screen readers work without extra code. */
export function MoodPicker({ value, onChange, name = "mood", compact = false }: { value: number | null; onChange: (v: number) => void; name?: string; compact?: boolean }) {
  const t = useTranslations("mood.scale");
  const id = useId();
  return (
    <div className="grid grid-cols-5 gap-2" role="radiogroup" aria-label={t("label")}>
      {[1, 2, 3, 4, 5].map((n) => (
        <label key={n} className={`choice flex min-w-0 flex-col items-center gap-2 px-1 text-center ${compact ? "py-3" : "py-4"}`}>
          <input type="radio" className="sr-only" name={`${name}${id}`} checked={value === n} onChange={() => onChange(n)} />
          <Face score={n} size={compact ? 36 : 44} /><span className="small font-medium">{t(`s${n}` as "s1")}</span>
        </label>
      ))}
    </div>
  );
}

export function Switch({ checked, onChange, label, hint, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: string; hint?: string; disabled?: boolean }) {
  const id = useId();
  return (
    <div className="flex items-start justify-between gap-6 py-3">
      <div><div id={id} className="h3">{label}</div>{hint && <p id={`${id}h`} className="small mt-0.5 max-w-prose text-muted">{hint}</p>}</div>
      <button type="button" role="switch" aria-checked={checked} aria-labelledby={id} aria-describedby={hint ? `${id}h` : undefined} disabled={disabled} onClick={() => onChange(!checked)}
        className={`relative mt-0.5 h-8 w-14 shrink-0 rounded-full transition-colors ${checked ? "bg-accent" : "bg-field"}`}>
        <span className={`absolute top-1 size-6 rounded-full bg-surface transition-[inset-inline-start] ${checked ? "start-7" : "start-1"}`} />
      </button>
    </div>
  );
}
