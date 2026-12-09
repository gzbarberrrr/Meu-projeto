import "server-only";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { computeProgress, MEAL_ORDER, type PlannedMeal, type PlannedWorkout } from "@/lib/day/progress";
import type { Locale } from "@/i18n/routing";

type Localized = Record<string, string> | null;
const pick = (v: Localized, locale: Locale) => (v ? (v[locale] ?? v["pt-PT"] ?? "") : "");

/**
 * O plano do dia (refeições e treinos). É a MESMA consulta usada no Hoje e no Comer,
 * para que os dois ecrãs mostrem sempre exatamente o mesmo plano.
 */
export const getDayPlan = cache(async (userId: string, date: string, locale: Locale) => {
  const supabase = await createClient();
  const [{ data: meals }, { data: workouts }] = await Promise.all([
    supabase
      .from("meal_plans")
      .select("id, meal_type, done, recipe:recipes (id, slug, title, kcal, protein_g, image_url, prep_minutes)")
      .eq("user_id", userId)
      .eq("day", date),
    supabase
      .from("workout_plans")
      .select("id, done, actual_minutes, workout:workouts (id, slug, title, duration_minutes, image_url)")
      .eq("user_id", userId)
      .eq("day", date),
  ]);

  type MealRow = { id: number; meal_type: string; done: boolean; recipe: { id: string; slug: string; title: Localized; kcal: number; protein_g: number; image_url: string | null; prep_minutes: number } | null };
  type WorkoutRow = { id: number; done: boolean; actual_minutes: number | null; workout: { id: string; slug: string; title: Localized; duration_minutes: number; image_url: string | null } | null };

  const plannedMeals: PlannedMeal[] = ((meals ?? []) as unknown as MealRow[])
    .filter((m) => m.recipe)
    .map((m) => ({
      id: m.id,
      mealType: m.meal_type,
      done: m.done,
      recipe: {
        id: m.recipe!.id,
        slug: m.recipe!.slug,
        title: pick(m.recipe!.title, locale),
        kcal: m.recipe!.kcal,
        proteinG: Number(m.recipe!.protein_g),
        imageUrl: m.recipe!.image_url,
        prepMinutes: m.recipe!.prep_minutes,
      },
    }))
    .sort((a, b) => MEAL_ORDER.indexOf(a.mealType as never) - MEAL_ORDER.indexOf(b.mealType as never));

  const plannedWorkouts: PlannedWorkout[] = ((workouts ?? []) as unknown as WorkoutRow[])
    .filter((w) => w.workout)
    .map((w) => ({
      id: w.id,
      done: w.done,
      actualMinutes: w.actual_minutes,
      workout: {
        id: w.workout!.id,
        slug: w.workout!.slug,
        title: pick(w.workout!.title, locale),
        durationMinutes: w.workout!.duration_minutes,
        imageUrl: w.workout!.image_url,
      },
    }));

  return { meals: plannedMeals, workouts: plannedWorkouts };
});

export const getDayProgress = cache(async (userId: string, date: string, locale: Locale) => {
  const supabase = await createClient();
  const [plan, { data: logs }, { data: water }] = await Promise.all([
    getDayPlan(userId, date, locale),
    supabase.from("meal_logs").select("kcal, protein_g, confirmed").eq("user_id", userId).eq("date", date),
    supabase.from("water_logs").select("ml").eq("user_id", userId).eq("date", date).maybeSingle(),
  ]);
  return computeProgress(
    plan.meals,
    (logs ?? []).map((l) => ({ kcal: l.kcal, proteinG: l.protein_g == null ? null : Number(l.protein_g), confirmed: l.confirmed })),
    plan.workouts,
    water?.ml ?? 0,
  );
});
