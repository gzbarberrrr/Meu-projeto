import "server-only";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { addDays } from "@/lib/dates";
import { computeProgress, MEAL_ORDER, type PlannedMeal, type PlannedWorkout } from "@/lib/day/progress";
import type { Locale } from "@/i18n/routing";

type Localized = Record<string, string> | null;
const pick = (v: Localized, locale: Locale) => (v ? (v[locale] ?? v["pt-PT"] ?? "") : "");

export interface DayPlan {
  meals: PlannedMeal[];
  workouts: PlannedWorkout[];
}

type MealRow = {
  id: number;
  day: string;
  meal_type: string;
  done: boolean;
  recipe: {
    id: string;
    slug: string;
    title: Localized;
    kcal: number;
    protein_g: number;
    carbs_g: number;
    fat_g: number;
    benefits: string[];
    portions: Localized;
    image_url: string | null;
    prep_minutes: number;
  } | null;
};
type WorkoutRow = {
  id: number;
  day: string;
  done: boolean;
  actual_minutes: number | null;
  workout: { id: string; slug: string; title: Localized; duration_minutes: number; image_url: string | null; category: string } | null;
};

/**
 * Os planos (refeições e treinos) de um intervalo de dias, por dia. É a ÚNICA leitura dos planos:
 * Hoje, Comer e Mexer passam todos por aqui, para mostrarem sempre exatamente o mesmo plano.
 */
export const getPlanRange = cache(async (userId: string, from: string, to: string, locale: Locale): Promise<Record<string, DayPlan>> => {
  const supabase = await createClient();
  const [{ data: meals }, { data: workouts }] = await Promise.all([
    supabase
      .from("meal_plans")
      .select("id, day, meal_type, done, recipe:recipes (id, slug, title, kcal, protein_g, carbs_g, fat_g, benefits, portions, image_url, prep_minutes)")
      .eq("user_id", userId)
      .gte("day", from)
      .lte("day", to),
    supabase
      .from("workout_plans")
      .select("id, day, done, actual_minutes, workout:workouts (id, slug, title, duration_minutes, image_url, category)")
      .eq("user_id", userId)
      .gte("day", from)
      .lte("day", to),
  ]);

  const out: Record<string, DayPlan> = {};
  for (let d = from; d <= to; d = addDays(d, 1)) out[d] = { meals: [], workouts: [] };

  for (const m of (meals ?? []) as unknown as MealRow[]) {
    if (!m.recipe || !out[m.day]) continue;
    const r = m.recipe;
    out[m.day].meals.push({
      id: m.id,
      mealType: m.meal_type,
      done: m.done,
      recipe: {
        id: r.id,
        slug: r.slug,
        title: pick(r.title, locale),
        kcal: r.kcal,
        proteinG: Number(r.protein_g),
        carbsG: Number(r.carbs_g),
        fatG: Number(r.fat_g),
        benefits: r.benefits ?? [],
        portions: pick(r.portions, locale) || undefined,
        imageUrl: r.image_url,
        prepMinutes: r.prep_minutes,
      },
    });
  }
  for (const w of (workouts ?? []) as unknown as WorkoutRow[]) {
    if (!w.workout || !out[w.day]) continue;
    out[w.day].workouts.push({
      id: w.id,
      done: w.done,
      actualMinutes: w.actual_minutes,
      workout: {
        id: w.workout.id,
        slug: w.workout.slug,
        title: pick(w.workout.title, locale),
        durationMinutes: w.workout.duration_minutes,
        imageUrl: w.workout.image_url,
        category: w.workout.category,
      },
    });
  }
  for (const day of Object.values(out)) {
    day.meals.sort((a, b) => MEAL_ORDER.indexOf(a.mealType as never) - MEAL_ORDER.indexOf(b.mealType as never));
    day.workouts.sort((a, b) => a.id - b.id);
  }
  return out;
});

/** O plano de um dia: o mesmo no Hoje, no Comer e no Mexer. */
export const getDayPlan = cache(async (userId: string, date: string, locale: Locale): Promise<DayPlan> => {
  const range = await getPlanRange(userId, date, date, locale);
  return range[date] ?? { meals: [], workouts: [] };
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
