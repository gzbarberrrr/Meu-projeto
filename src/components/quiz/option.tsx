"use client";

import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

/** Opção grande (≥ 48px), com estado visível também sem cor (marca de verificação). */
export function Option({
  selected,
  onClick,
  children,
  disabled,
  multi,
}: {
  selected: boolean;
  onClick: () => void;
  children: React.ReactNode;
  disabled?: boolean;
  multi?: boolean;
}) {
  return (
    <button
      type="button"
      role={multi ? "checkbox" : "radio"}
      aria-checked={selected}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "flex min-h-14 w-full items-center justify-between gap-3 rounded-lg border-2 bg-surface px-5 py-3 text-left text-base font-medium transition-colors",
        selected ? "border-primary bg-primary/5 text-foreground" : "border-border hover:border-primary/60",
        disabled && "opacity-60",
      )}
    >
      <span>{children}</span>
      <span
        aria-hidden
        className={cn(
          "flex size-7 shrink-0 items-center justify-center border-2",
          multi ? "rounded-md" : "rounded-full",
          selected ? "border-primary bg-primary text-primary-foreground" : "border-border",
        )}
      >
        {selected ? <Check className="size-4" strokeWidth={3} /> : null}
      </span>
    </button>
  );
}
