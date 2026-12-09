/** Anel de progresso acessível (o valor também aparece em texto). */
export function ProgressRing({ label, value, target, unit, ratio, children }: { label: string; value: string; target: string; unit?: string; ratio: number; children?: React.ReactNode }) {
  const r = 34;
  const c = 2 * Math.PI * r;
  return (
    <div className="flex flex-col items-center gap-2 text-center">
      <div className="relative size-24">
        <svg viewBox="0 0 80 80" className="size-24 -rotate-90" aria-hidden>
          <circle cx="40" cy="40" r={r} fill="none" strokeWidth="8" className="stroke-border" />
          <circle
            cx="40"
            cy="40"
            r={r}
            fill="none"
            strokeWidth="8"
            strokeLinecap="round"
            className="stroke-primary"
            strokeDasharray={c}
            strokeDashoffset={c * (1 - ratio)}
          />
        </svg>
        <span className="absolute inset-0 flex items-center justify-center text-lg font-semibold">{Math.round(ratio * 100)}%</span>
      </div>
      <p className="font-semibold">{label}</p>
      <p className="text-muted">
        {value} / {target}
        {unit ? ` ${unit}` : ""}
      </p>
      {children}
    </div>
  );
}
