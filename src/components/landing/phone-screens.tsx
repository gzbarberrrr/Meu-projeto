import { useTranslations } from "next-intl";
import { Check, Dumbbell, Moon, Utensils } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Imagens da app na página inicial, desenhadas em HTML (e não capturas de ecrã):
 * ficam leves, nítidas em qualquer ecrã e traduzidas em todos os idiomas.
 * São ilustrações, por isso o leitor de ecrã ouve só a descrição.
 */
export function Phone({ label, className, children }: { label: string; className?: string; children: React.ReactNode }) {
  return (
    <div role="img" aria-label={label} className={cn("w-[17.5rem] shrink-0 rounded-[2.75rem] bg-[#2b2227] p-2.5 shadow-2xl shadow-primary/25", className)}>
      <div aria-hidden className="flex h-[33rem] flex-col gap-3 overflow-hidden rounded-[2.25rem] bg-background p-4 text-foreground">
        <div className="mx-auto h-1.5 w-16 rounded-full bg-border" />
        {children}
      </div>
    </div>
  );
}

function Ring({ value }: { value: number }) {
  const r = 34;
  const c = 2 * Math.PI * r;
  return (
    <svg viewBox="0 0 80 80" className="size-20 -rotate-90">
      <circle cx="40" cy="40" r={r} fill="none" strokeWidth="9" className="stroke-border" />
      <circle cx="40" cy="40" r={r} fill="none" strokeWidth="9" strokeLinecap="round" className="stroke-secondary" strokeDasharray={c} strokeDashoffset={c * (1 - value)} />
    </svg>
  );
}

export function TodayScreen() {
  const t = useTranslations("Home.mock");
  return (
    <>
      <div>
        <p className="text-muted">{t("today.date")}</p>
        <p className="font-serif text-2xl font-semibold text-primary">{t("today.greeting")}</p>
      </div>
      <div className="flex items-center gap-4 rounded-2xl bg-surface p-3 shadow-sm">
        <Ring value={0.65} />
        <div>
          <p className="font-semibold">{t("today.protein")}</p>
          <p className="text-muted">{t("today.proteinValue")}</p>
        </div>
      </div>
      <div className="rounded-2xl bg-surface p-3 shadow-sm">
        <p className="font-semibold">{t("today.checkin")}</p>
        <div className="mt-2 flex gap-2">
          {["😴", "🙂", "😊"].map((face, i) => (
            <span key={face} className={cn("flex size-11 items-center justify-center rounded-full border-2 text-xl", i === 2 ? "border-primary bg-primary/10" : "border-border")}>
              {face}
            </span>
          ))}
        </div>
      </div>
      <div className="flex items-center gap-3 rounded-2xl bg-primary p-3 text-primary-foreground">
        <Utensils className="size-6 shrink-0" />
        <div>
          <p className="font-semibold">{t("today.meal")}</p>
          <p>{t("today.mealInfo")}</p>
        </div>
      </div>
    </>
  );
}

export function EatScreen() {
  const t = useTranslations("Home.mock");
  const meals = ["breakfast", "lunch", "dinner"] as const;
  const colors = ["bg-[#f3d9c9]", "bg-[#e3d0dc]", "bg-[#d6e5d9]"];
  return (
    <>
      <p className="font-serif text-2xl font-semibold text-primary">{t("eat.title")}</p>
      {meals.map((meal, i) => (
        <div key={meal} className="flex items-center gap-3 rounded-2xl bg-surface p-2.5 shadow-sm">
          <span className={cn("size-14 shrink-0 rounded-xl", colors[i])} />
          <div className="min-w-0">
            <p className="text-muted">{t(`eat.${meal}.when`)}</p>
            <p className="font-semibold leading-snug">{t(`eat.${meal}.name`)}</p>
          </div>
        </div>
      ))}
      <p className="mt-auto rounded-full bg-secondary/15 px-3 py-2 text-center font-semibold text-secondary-ink">{t("eat.swap")}</p>
    </>
  );
}

export function MoveScreen() {
  const t = useTranslations("Home.mock");
  return (
    <>
      <p className="font-serif text-2xl font-semibold text-primary">{t("move.title")}</p>
      <div className="flex flex-col gap-2 rounded-2xl bg-primary p-4 text-primary-foreground">
        <Dumbbell className="size-7" />
        <p className="text-xl font-semibold">{t("move.workout")}</p>
        <p>{t("move.minutes")}</p>
      </div>
      <p className="font-semibold">{t("move.week")}</p>
      <div className="flex justify-between">
        {[true, true, true, false].map((done, i) => (
          <span key={i} className={cn("flex size-12 items-center justify-center rounded-full border-2", done ? "border-success bg-success text-white" : "border-border")}>
            {done ? <Check className="size-6" /> : null}
          </span>
        ))}
      </div>
      <p className="mt-auto rounded-2xl bg-surface p-3 shadow-sm">{t("move.lowEnergy")}</p>
    </>
  );
}

export function FeelScreen() {
  const t = useTranslations("Home.mock");
  const bars = [0.45, 0.55, 0.5, 0.7, 0.65, 0.8, 0.85];
  return (
    <>
      <p className="font-serif text-2xl font-semibold text-primary">{t("feel.title")}</p>
      <div className="rounded-2xl bg-surface p-3 shadow-sm">
        <p className="flex items-center gap-2 font-semibold">
          <Moon className="size-5 text-primary" />
          {t("feel.sleep")}
        </p>
        <div className="mt-3 flex h-32 items-end justify-between gap-1.5">
          {bars.map((h, i) => (
            <span key={i} className="w-full rounded-t-md bg-primary/80" style={{ height: `${h * 100}%` }} />
          ))}
        </div>
        <p className="mt-2 text-muted">{t("feel.week")}</p>
      </div>
      <div className="rounded-2xl bg-surface p-3 shadow-sm">
        <p className="font-semibold">{t("feel.pattern")}</p>
        <p className="text-muted">{t("feel.patternText")}</p>
      </div>
    </>
  );
}
