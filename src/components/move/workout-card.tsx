"use client";

import { useOptimistic, useTransition } from "react";
import { useTranslations } from "next-intl";
import { Check, Clock, Play } from "lucide-react";
import { Link, useRouter } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { track } from "@/lib/analytics/client";
import type { PlannedWorkout } from "@/lib/day/progress";
import { setWorkoutDone } from "@/server/app/checkins";

/** Treino de hoje: começar com o leitor ou marcar como feito (ex.: caminhada feita sem a app). */
export function WorkoutCard({ item }: { item: PlannedWorkout }) {
  const t = useTranslations("Move");
  const td = useTranslations("DayPlan");
  const router = useRouter();
  const [done, setDone] = useOptimistic(item.done);
  const [, start] = useTransition();
  const w = item.workout;

  const toggle = () =>
    start(async () => {
      const next = !done;
      setDone(next);
      const res = await setWorkoutDone(item.id, next);
      if (res.ok && next) track("workout_done", { category: w.category ?? "", minutes: w.durationMinutes });
      router.refresh();
    });

  return (
    <article className="flex flex-col overflow-hidden rounded-2xl border border-border bg-surface" aria-labelledby={`w-${item.id}`}>
      {w.imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={w.imageUrl} alt="" className="aspect-[16/9] w-full object-cover" loading="lazy" />
      ) : null}
      <div className="flex flex-col gap-3 p-4">
        {w.category ? <p className="font-semibold text-secondary-ink">{t(`category.${w.category}`)}</p> : null}
        <h3 id={`w-${item.id}`} className={cn("text-xl font-semibold", done && "text-muted line-through")}>
          <Link href={`/mexer/treino/${w.slug}`} className="underline-offset-4 hover:underline">
            {w.title}
          </Link>
        </h3>
        <p className="flex items-center gap-2 text-muted">
          <Clock className="size-5" aria-hidden /> {td("minutes", { minutes: w.durationMinutes })}
        </p>
        <div className="flex flex-wrap gap-3">
          {!done ? (
            <Button asChild>
              <Link href={`/mexer/treino/${w.slug}/fazer`}>
                <Play aria-hidden /> {t("start")}
              </Link>
            </Button>
          ) : null}
          <Button
            variant={done ? "primary" : "outline"}
            role="checkbox"
            aria-checked={done}
            aria-label={td(done ? "markUndone" : "markDone", { title: w.title })}
            onClick={toggle}
          >
            <Check aria-hidden /> {t("done")}
          </Button>
        </div>
      </div>
    </article>
  );
}
