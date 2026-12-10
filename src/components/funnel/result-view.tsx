"use client";

import { useLocale, useTranslations } from "next-intl";
import { Clock, Dumbbell } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { calculateTargets } from "@/lib/nutrition/targets";
import { topSymptoms, type QuizAnswers } from "@/lib/quiz/definition";
import { pickPreviewDay, type PreviewRecipe, type PreviewWorkout } from "@/lib/quiz/preview";
import { formatNumber } from "@/lib/format";
import { asLocale, LOCALE_META } from "@/i18n/locales";

export interface ResultViewProps {
  sessionId: string;
  name: string;
  answers: QuizAnswers;
  recipes: PreviewRecipe[];
  workouts: PreviewWorkout[];
  /** Nota personalizada (texto com IA, só com consentimento), mostrada depois dos sintomas. */
  aiNote?: React.ReactNode;
}

export function ResultView({ sessionId, name, answers: a, recipes, workouts, aiNote }: ResultViewProps) {
  const t = useTranslations("Result");
  const tq = useTranslations("Quiz");
  const locale = useLocale();
  const symptoms = topSymptoms(a);
  const targets =
    a.age && a.heightCm && a.weightKg && a.activity && a.goal
      ? calculateTargets({ ageYears: a.age, heightCm: a.heightCm, weightKg: a.weightKg, activityLevel: a.activity, goal: a.goal })
      : null;
  const day = pickPreviewDay(recipes, workouts, a, LOCALE_META[asLocale(locale)].region);
  const title = (o: Record<string, string>) => o[locale] ?? o["pt-PT"];

  return (
    <article className="flex flex-col gap-8">
      <h1 className="text-3xl font-semibold">{t("title", { name, phase: t(`phase.${a.phase ?? "unknown"}`) })}</h1>

      <section className="flex flex-col gap-4">
        <h2 className="text-2xl font-semibold">{t("symptomsTitle")}</h2>
        {symptoms.length ? (
          <ul className="flex flex-col gap-3">
            {symptoms.map((s) => (
              <li key={s}>
                <Card className="p-5">
                  <p className="font-semibold text-primary">{tq(`symptom.${s}`)}</p>
                  <p className="mt-1">{t(`symptomPlan.${s}`)}</p>
                </Card>
              </li>
            ))}
          </ul>
        ) : (
          <p>{t("noSymptoms")}</p>
        )}
      </section>

      {aiNote}

      {targets ? (
        <section className="flex flex-col gap-3">
          <h2 className="text-2xl font-semibold">{t("targetTitle")}</h2>
          <Card className="border-primary/30 bg-primary/5">
            <p className="text-xl" data-testid="result-target">
              {t("target", {
                kcal: formatNumber(targets.kcal, locale),
                protein: formatNumber(targets.proteinG, locale),
                purpose: t(`purpose.${targets.effectiveGoal}`),
              })}
            </p>
            {targets.explanation.weightLossBlocked ? <p className="mt-3">{t("weightLossBlocked")}</p> : null}
            <p className="mt-3 text-muted">{t("howCalculated")}</p>
          </Card>
        </section>
      ) : null}

      <section className="flex flex-col gap-4">
        <h2 className="text-2xl font-semibold">{t("dayTitle")}</h2>
        {day.meals.length === 0 && !day.workout ? <p className="text-muted">{t("dayEmpty")}</p> : null}
        <ul className="flex flex-col gap-4">
          {day.meals.map(({ meal, recipe }) => (
            <li key={meal}>
              <Card className="flex gap-4 p-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={recipe.image_url} alt="" className="size-24 shrink-0 rounded-lg object-cover" loading="lazy" />
                <div>
                  <p className="text-muted">{t(`meal.${meal}`)}</p>
                  <p className="font-semibold">{title(recipe.title)}</p>
                  <p className="mt-1 flex items-center gap-2 text-muted">
                    <Clock className="size-4" aria-hidden /> {t("minutes", { minutes: recipe.prep_minutes })}
                    <span aria-hidden>·</span> {t("kcal", { kcal: formatNumber(recipe.kcal, locale) })}
                  </p>
                </div>
              </Card>
            </li>
          ))}
          {day.workout ? (
            <li>
              <Card className="flex gap-4 p-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={day.workout.image_url} alt="" className="size-24 shrink-0 rounded-lg object-cover" loading="lazy" />
                <div>
                  <p className="flex items-center gap-2 text-muted">
                    <Dumbbell className="size-4" aria-hidden /> {t("workoutLabel")}
                  </p>
                  <p className="font-semibold">{title(day.workout.title)}</p>
                  <p className="mt-1 text-muted">{t("minutes", { minutes: day.workout.duration_minutes })}</p>
                </div>
              </Card>
            </li>
          ) : null}
        </ul>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-2xl font-semibold">{t("expectationTitle")}</h2>
        <p>{t("expectation")}</p>
      </section>

      <Button asChild size="lg" className="w-full">
        <Link href={`/planos?s=${sessionId}`}>{t("cta")}</Link>
      </Button>
    </article>
  );
}
