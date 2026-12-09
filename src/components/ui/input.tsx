import * as React from "react";
import { cn } from "@/lib/utils";

export function Input({ className, type = "text", ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      type={type}
      className={cn(
        "min-h-touch w-full rounded-lg border-2 border-border bg-surface px-4 py-3 text-base text-foreground placeholder:text-muted",
        "focus-visible:border-primary aria-[invalid=true]:border-error",
        className,
      )}
      {...props}
    />
  );
}
