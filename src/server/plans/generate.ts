import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createServiceClient } from "@/lib/supabase/server";
import { addDays, todayIn, weekStart } from "@/lib/dates";
import { planWeekMeals, planWeekWorkouts, type EngineProfile } from "@/lib/plans/engine";
import { loadEngineContent } from "./content";
import { readTargets } from "@/server/app/profile";

interface ProfileRow {
  id: string;
  country: "PT" | "BR" | null;
  timezone: string | null;
  restrictions: string[];
  foods_to_avoid: string[];
  goal: string | null;
  main_symptom: string | null;
  symptoms: string[];
  cooking_time: string | null;
  limitations: string[];
  strength_experience: string | null;
}

export function toEngineProfile(p: ProfileRow): EngineProfile {
  return {
    region: p.country === "BR" ? "BR" : "PT",
    restrictions: p.restrictions ?? [],
    foodsToAvoid: p.foods_to_avoid ?? [],
    goal: p.goal,
    mainSymptom: p.main_symptom,
    symptoms: p.symptoms ?? [],
    cookingTime: p.cooking_time,
    limitations: p.limitations ?? [],
    strengthExperience: p.strength_experience,
  };
}

export const PROFILE_FOR_ENGINE =
  "id, country, timezone, restrictions, foods_to_avoid, goal, main_symptom, symptoms, cooking_time, limitations, strength_experience";

export type GenerateResult = { status: "created" | "exists" | "updated" | "no_targets" | "no_profile"; meals: number; workouts: number };

/**
 * Gera (ou completa) o plano da semana de uma utilizadora. Idempotente.
 * Com `fromDate`, refaz a partir desse dia (ex.: mudou as restrições), mantendo o que já marcou como feito.
 */
export async function generateWeekPlan(userId: string, opts: { date?: string; fromDate?: string; db?: SupabaseClient } = {}): Promise<GenerateResult> {
  const db = opts.db ?? createServiceClient();
  const { data: profile } = await db.from("profiles").select(PROFILE_FOR_ENGINE).eq("id", userId).maybeSingle<ProfileRow>();
  if (!profile) return { status: "no_profile", meals: 0, workouts: 0 };
  const today = opts.date ?? todayIn(profile.timezone || "Europe/Lisbon");
  const start = weekStart(opts.fromDate ?? today);
  const end = addDays(start, 6);
  const from = opts.fromDate && opts.fromDate > start ? opts.fromDate : start;

  const [{ data: existingMeals }, { data: existingWorkouts }, targets] = await Promise.all([
    db.from("meal_plans").select("id, day, recipe_id, done").eq("user_id", userId).gte("day", start).lte("day", end),
    db.from("workout_plans").select("id, day, done").eq("user_id", userId).gte("day", start).lte("day", end),
    readTargets(db, userId, end),
  ]);
  if (!targets) return { status: "no_targets", meals: 0, workouts: 0 };
  if (!opts.fromDate && (existingMeals?.length || existingWorkouts?.length)) return { status: "exists", meals: existingMeals?.length ?? 0, workouts: existingWorkouts?.length ?? 0 };

  // Dias a (re)fazer: de `from` até domingo. Mantém tudo o que já foi feito e os dias anteriores.
  const keepMeals = (existingMeals ?? []).filter((m) => m.day < from || m.done);
  const keepDays = new Set((existingMeals ?? []).filter((m) => m.day >= from && m.done).map((m) => m.day));
  const dates = Array.from({ length: 7 }, (_, i) => addDays(start, i)).filter((d) => d >= from && !keepDays.has(d));
  const used = new Map<string, number>();
  for (const m of keepMeals) used.set(m.recipe_id, (used.get(m.recipe_id) ?? 0) + 1);

  const content = await loadEngineContent(db);
  const engineProfile = toEngineProfile(profile);
  const meals = planWeekMeals(content.recipes, engineProfile, { kcal: targets.kcal, proteinG: targets.protein_g }, dates, userId, used);
  const workouts = planWeekWorkouts(content.workouts, engineProfile, start, `${userId}:${start}`).filter((w) => w.date >= from);

  if (opts.fromDate) {
    await db.from("meal_plans").delete().eq("user_id", userId).in("day", dates).eq("done", false);
    await db.from("workout_plans").delete().eq("user_id", userId).gte("day", from).lte("day", end).eq("done", false);
  }
  const mealRows = meals.flatMap((d) => d.meals.map((m) => ({ user_id: userId, week_start: start, day: d.date, meal_type: m.mealType, recipe_id: m.recipeId })));
  const doneWorkoutDays = new Set((existingWorkouts ?? []).filter((w) => w.done && w.day >= from).map((w) => w.day));
  const workoutRows = workouts
    .filter((w) => !(opts.fromDate && doneWorkoutDays.has(w.date)))
    .map((w) => ({ user_id: userId, week_start: start, day: w.date, workout_id: w.workoutId }));
  if (mealRows.length) await db.from("meal_plans").upsert(mealRows, { onConflict: "user_id,day,meal_type", ignoreDuplicates: true });
  if (workoutRows.length) await db.from("workout_plans").upsert(workoutRows, { onConflict: "user_id,day,workout_id", ignoreDuplicates: true });
  return { status: opts.fromDate ? "updated" : "created", meals: mealRows.length, workouts: workoutRows.length };
}

/** Garante que existe plano para a semana de hoje (chamado ao abrir o Hoje/Comer/Mexer). */
export async function ensureWeekPlan(userId: string, today: string) {
  try {
    return await generateWeekPlan(userId, { date: today });
  } catch {
    return null;
  }
}
