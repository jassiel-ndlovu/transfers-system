import type { ComponentProps } from "react";

const box =
  "w-full rounded-2xl border border-slate-200 bg-white px-4 text-navy shadow-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/25";

export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-2 text-sm text-slate-500">
      {label}
      {children}
    </label>
  );
}

export function Input(props: ComponentProps<"input">) {
  return <input {...props} className={`${box} h-16 text-2xl font-semibold`} />;
}

export function Select(props: ComponentProps<"select">) {
  return (
    <span className="relative">
      <select {...props} className={`${box} h-16 appearance-none pr-10 text-base font-medium`} />
      <span aria-hidden className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-brand">
        ▾
      </span>
    </span>
  );
}
