"use client";

import { useOptimistic, useTransition } from "react";
import { useTranslations } from "next-intl";
import { Check, Clock } from "lucide-react";
import { useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { track } from "@/lib/analytics/client";
import type { PlannedMeal, PlannedWorkout } from "@/lib/day/progress";
import { setMealDone, setWorkoutDone } from "@/server/app/checkins";

type Item = { key: string; kind: "meal" | "workout"; id: number; done: boolean; title: string; subtitle: string; imageUrl: string | null };

/** Refeições e treino do dia com marcação de feito (o mesmo plano do Comer e do Mexer). */
export function DayPlanList({ meals, workouts }: { meals: PlannedMeal[]; workouts: PlannedWorkout[] }) {
  const t = useTranslations("DayPlan");
  const router = useRouter();
  const items: Item[] = [
    ...meals.map((m) => ({
      key: `m${m.id}`,
      kind: "meal" as const,
      id: m.id,
      done: m.done,
      title: m.recipe.title,
      subtitle: `${t(`meal.${m.mealType}`)} · ${t("minutes", { minutes: m.recipe.prepMinutes })}`,
      imageUrl: m.recipe.imageUrl,
    })),
    ...workouts.map((w) => ({
      key: `w${w.id}`,
      kind: "workout" as const,
      id: w.id,
      done: w.done,
      title: w.workout.title,
      subtitle: `${t("workout")} · ${t("minutes", { minutes: w.workout.durationMinutes })}`,
      imageUrl: w.workout.imageUrl,
    })),
  ];
  const [optimistic, setOptimistic] = useOptimistic(items, (cur, { key, done }: { key: string; done: boolean }) =>
    cur.map((i) => (i.key === key ? { ...i, done } : i)),
  );
  const [, start] = useTransition();

  const toggle = (item: Item) =>
    start(async () => {
      const done = !item.done;
      setOptimistic({ key: item.key, done });
      const res = item.kind === "meal" ? await setMealDone(item.id, done) : await setWorkoutDone(item.id, done);
      if (res.ok && done) track(item.kind === "meal" ? "meal_marked" : "workout_done", {});
      router.refresh();
    });

  return (
    <ul className="flex flex-col gap-3">
      {optimistic.map((item) => (
        <li key={item.key} className="flex items-center gap-4 rounded-2xl border border-border bg-surface p-3">
          {item.imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={item.imageUrl} alt="" className="size-16 shrink-0 rounded-xl object-cover" />
          ) : null}
          <div className="min-w-0 flex-1">
            <p className={cn("font-semibold", item.done && "text-muted line-through")}>{item.title}</p>
            <p className="flex items-center gap-1 text-muted">
              <Clock className="size-4" aria-hidden /> {item.subtitle}
            </p>
          </div>
          <button
            type="button"
            role="checkbox"
            aria-checked={item.done}
            aria-label={t(item.done ? "markUndone" : "markDone", { title: item.title })}
            onClick={() => toggle(item)}
            className={cn(
              "flex size-12 shrink-0 items-center justify-center rounded-full border-2",
              item.done ? "border-success-ink bg-success-ink text-background" : "border-border bg-surface",
            )}
          >
            {item.done ? <Check aria-hidden /> : null}
          </button>
        </li>
      ))}
    </ul>
  );
}
