"use client";

import { useOptimistic, useTransition } from "react";
import { cn } from "@/lib/utils";

/** Interruptor acessível (role="switch") com alvo de toque ≥ 48 px. */
export function SwitchRow({ label, hint, checked, onChange, disabled }: { label: string; hint?: string; checked: boolean; onChange: (v: boolean) => Promise<unknown>; disabled?: boolean }) {
  const [optimistic, set] = useOptimistic(checked);
  const [pending, start] = useTransition();
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="flex flex-col">
        <span className="font-semibold">{label}</span>
        {hint ? <span className="text-muted">{hint}</span> : null}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={optimistic}
        aria-label={label}
        disabled={disabled || pending}
        onClick={() =>
          start(async () => {
            set(!optimistic);
            await onChange(!optimistic);
          })
        }
        className={cn(
          "relative h-12 w-20 shrink-0 rounded-full border-2 transition-colors disabled:opacity-60",
          optimistic ? "border-primary bg-primary" : "border-border bg-border",
        )}
      >
        <span className={cn("absolute top-1 size-9 rounded-full bg-surface shadow transition-all", optimistic ? "left-9" : "left-1")} aria-hidden />
      </button>
    </div>
  );
}
