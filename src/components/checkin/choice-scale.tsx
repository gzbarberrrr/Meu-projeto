"use client";

import { cn } from "@/lib/utils";

/** Escolha de 1 opção entre poucas, em botões grandes (radio acessível). */
export function ChoiceScale<T extends string | number>({
  label,
  options,
  value,
  onChange,
  display,
  describe,
}: {
  label: string;
  options: readonly T[];
  value: T | null;
  onChange: (v: T) => void;
  display: (v: T) => React.ReactNode;
  describe: (v: T) => string;
}) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 text-xl font-semibold">{label}</legend>
      <div role="radiogroup" aria-label={label} className="grid grid-cols-5 gap-2">
        {options.map((o) => {
          const selected = value === o;
          return (
            <button
              key={String(o)}
              type="button"
              role="radio"
              aria-checked={selected}
              aria-label={describe(o)}
              onClick={() => onChange(o)}
              className={cn(
                "flex min-h-14 items-center justify-center rounded-xl border-2 text-2xl font-semibold transition-colors",
                selected ? "border-primary bg-primary text-primary-foreground" : "border-border bg-surface hover:border-primary",
              )}
            >
              {display(o)}
            </button>
          );
        })}
      </div>
      <p className="min-h-7 text-muted" aria-live="polite">
        {value !== null ? describe(value) : ""}
      </p>
    </fieldset>
  );
}
