import { SubmitButton } from "./submit-button";
import type { ReactNode } from "react";

const input = "mt-1 min-h-11 w-full rounded-xl border border-line-2 bg-white px-3.5 text-[15px] text-ink";

export function Field({
  label, name, defaultValue, type = "text", required, placeholder, hint, step,
}: {
  label: string; name: string; defaultValue?: string | number | null; type?: string; required?: boolean; placeholder?: string; hint?: string; step?: string;
}) {
  return (
    <label className="block text-[13.5px] font-medium text-body">
      {label}
      <input name={name} type={type} step={step} required={required} placeholder={placeholder} defaultValue={defaultValue ?? ""} className={input} />
      {hint && <span className="mt-1 block text-[12.5px] font-normal text-muted">{hint}</span>}
    </label>
  );
}

export function Area({ label, name, defaultValue, rows = 5, hint, required }: { label: string; name: string; defaultValue?: string | null; rows?: number; hint?: string; required?: boolean }) {
  return (
    <label className="block text-[13.5px] font-medium text-body">
      {label}
      <textarea name={name} rows={rows} required={required} defaultValue={defaultValue ?? ""} className="mt-1 w-full rounded-xl border border-line-2 bg-white p-3.5 text-[15px] leading-relaxed text-ink" />
      {hint && <span className="mt-1 block text-[12.5px] font-normal text-muted">{hint}</span>}
    </label>
  );
}

export function Select({ label, name, defaultValue, options }: { label: string; name: string; defaultValue?: string | null; options: [string, string][] }) {
  return (
    <label className="block text-[13.5px] font-medium text-body">
      {label}
      <select name={name} defaultValue={defaultValue ?? options[0]?.[0]} className={input}>
        {options.map(([v, l]) => (
          <option key={v} value={v}>{l}</option>
        ))}
      </select>
    </label>
  );
}

export function Check({ label, name, defaultChecked }: { label: string; name: string; defaultChecked?: boolean }) {
  return (
    <label className="flex min-h-11 items-center gap-3 text-[15px]">
      <input type="checkbox" name={name} defaultChecked={defaultChecked} className="h-5 w-5" />
      {label}
    </label>
  );
}

export function Card({ title, children, action }: { title?: string; children: ReactNode; action?: ReactNode }) {
  return (
    <section className="rounded-3xl border border-line bg-white p-6">
      {(title || action) && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          {title && <h2 className="font-display text-lg font-bold">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function SaveButton({ label = "Save" }: { label?: string }) {
  return (
    <SubmitButton pendingText="Saving…" className="min-h-12 rounded-xl bg-navy px-6 font-semibold text-white hover:bg-navy-2">
      {label}
    </SubmitButton>
  );
}
