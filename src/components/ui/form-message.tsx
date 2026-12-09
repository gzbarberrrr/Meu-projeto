import { cn } from "@/lib/utils";

export function FormMessage({
  tone = "error",
  children,
  className,
}: {
  tone?: "error" | "success";
  children?: React.ReactNode;
  className?: string;
}) {
  if (!children) return null;
  return (
    <p
      role={tone === "error" ? "alert" : "status"}
      className={cn(
        "rounded-lg border-2 px-4 py-3 text-base",
        tone === "error" ? "border-error/40 text-error" : "border-success/50 text-success-ink",
        className,
      )}
    >
      {children}
    </p>
  );
}
