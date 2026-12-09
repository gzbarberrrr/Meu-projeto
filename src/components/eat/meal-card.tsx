"use client";

import { useOptimistic, useState, useTransition } from "react";
import { useLocale, useTranslations } from "next-intl";
import { ArrowLeftRight, Check, Clock, Loader2 } from "lucide-react";
import { Link, useRouter } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { formatNumber } from "@/lib/format";
import { track } from "@/lib/analytics/client";
import type { PlannedMeal } from "@/lib/day/progress";
import { setMealDone } from "@/server/app/checkins";
import { getSwapOptions, swapMeal, type SwapOption } from "@/server/plans/actions";

/** Uma refeição do plano: fotografia, tempo, porções, macros, benefícios, "Trocar" e "Feito" (secção 9.3). */
export function MealCard({ meal, hideCalories, canSwap }: { meal: PlannedMeal; hideCalories: boolean; canSwap: boolean }) {
  const t = useTranslations("Eat");
  const td = useTranslations("DayPlan");
  const locale = useLocale();
  const router = useRouter();
  const [done, setDone] = useOptimistic(meal.done);
  const [pending, start] = useTransition();
  const [options, setOptions] = useState<SwapOption[] | null>(null);
  const [swapOpen, setSwapOpen] = useState(false);
  const [error, setError] = useState(false);
  const r = meal.recipe;
  const n = (v: number) => formatNumber(v, locale);

  const toggleDone = () =>
    start(async () => {
      const next = !done;
      setDone(next);
      const res = await setMealDone(meal.id, next);
      if (res.ok && next) track("meal_marked", { meal_type: meal.mealType });
      router.refresh();
    });

  const openSwap = () => {
    setSwapOpen(true);
    setError(false);
    start(async () => setOptions(await getSwapOptions(meal.id, locale)));
  };

  const choose = (o: SwapOption) =>
    start(async () => {
      const res = await swapMeal(meal.id, o.id);
      if (!res.ok) {
        setError(true);
        return;
      }
      setSwapOpen(false);
      setOptions(null);
      router.refresh();
    });

  const macros = hideCalories
    ? t("macrosNoKcal", { protein: n(r.proteinG), carbs: n(r.carbsG ?? 0), fatG: n(r.fatG ?? 0) })
    : t("macros", { kcal: n(r.kcal), protein: n(r.proteinG), carbs: n(r.carbsG ?? 0), fatG: n(r.fatG ?? 0) });

  return (
    <article className="flex flex-col overflow-hidden rounded-2xl border border-border bg-surface" aria-labelledby={`meal-${meal.id}`}>
      {r.imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={r.imageUrl} alt="" className="aspect-[16/9] w-full object-cover" loading="lazy" />
      ) : null}
      <div className="flex flex-col gap-3 p-4">
        <p className="font-semibold text-secondary-ink">{td(`meal.${meal.mealType}`)}</p>
        <h3 id={`meal-${meal.id}`} className={cn("text-xl font-semibold", done && "text-muted line-through")}>
          <Link href={`/comer/receita/${r.slug}`} className="underline-offset-4 hover:underline">
            {r.title}
          </Link>
        </h3>
        <p className="flex items-center gap-2 text-muted">
          <Clock className="size-5" aria-hidden /> {td("minutes", { minutes: r.prepMinutes })}
        </p>
        {r.portions ? <p>{r.portions}</p> : null}
        <p className="text-muted">{macros}</p>
        {r.benefits?.length ? (
          <ul className="flex flex-wrap gap-2" aria-label={t("benefitsLabel")}>
            {r.benefits.map((b) => (
              <li key={b} className="rounded-full bg-secondary/15 px-3 py-1 text-secondary-ink">
                {t(`benefit.${b}`)}
              </li>
            ))}
          </ul>
        ) : null}

        <div className="flex flex-wrap gap-3">
          {canSwap && !done ? (
            <Button variant="outline" onClick={openSwap} aria-expanded={swapOpen} disabled={pending && swapOpen}>
              <ArrowLeftRight aria-hidden /> {t("swap")}
            </Button>
          ) : null}
          <Button
            variant={done ? "primary" : "outline"}
            role="checkbox"
            aria-checked={done}
            aria-label={td(done ? "markUndone" : "markDone", { title: r.title })}
            onClick={toggleDone}
          >
            <Check aria-hidden /> {t("done")}
          </Button>
        </div>

        {swapOpen ? (
          <section className="flex flex-col gap-3 rounded-xl bg-background p-3" aria-live="polite">
            <h4 className="font-semibold">{t("swapTitle")}</h4>
            {options === null ? (
              <p className="flex items-center gap-2 text-muted">
                <Loader2 className="size-5 animate-spin" aria-hidden /> {t("swapLoading")}
              </p>
            ) : options.length === 0 ? (
              <p>{t("swapNone")}</p>
            ) : (
              <ul className="flex flex-col gap-2">
                {options.map((o) => (
                  <li key={o.id}>
                    <button
                      type="button"
                      onClick={() => choose(o)}
                      disabled={pending}
                      className="flex min-h-touch w-full items-center gap-3 rounded-xl border border-border bg-surface p-2 text-left hover:border-primary"
                    >
                      {o.imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={o.imageUrl} alt="" className="size-14 shrink-0 rounded-lg object-cover" />
                      ) : null}
                      <span className="flex flex-col">
                        <span className="font-semibold">{o.title}</span>
                        <span className="text-muted">
                          {hideCalories
                            ? t("swapMetaNoKcal", { protein: n(o.proteinG), minutes: o.prepMinutes })
                            : t("swapMeta", { kcal: n(o.kcal), protein: n(o.proteinG), minutes: o.prepMinutes })}
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {error ? <p className="text-error">{t("swapError")}</p> : null}
            <Button variant="ghost" onClick={() => setSwapOpen(false)}>
              {t("keep")}
            </Button>
          </section>
        ) : null}
      </div>
    </article>
  );
}
