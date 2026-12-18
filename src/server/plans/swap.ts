import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createServiceClient } from "@/lib/supabase/server";
import { addDays } from "@/lib/dates";
import { swapAlternatives, type EngineRecipe, type EngineWorkout, type MealType } from "@/lib/plans/engine";
import { loadEngineContent } from "./content";
import { PROFILE_FOR_ENGINE, toEngineProfile } from "./generate";

/**
 * Regras das trocas, partilhadas pelo botão "Trocar" e pelas propostas do assistente:
 * a mesma validação em todo o lado, e nada é gravado sem a confirmação dela.
 */
export async function mealSwapContext(userId: string, mealPlanId: number, db: SupabaseClient = createServiceClient()) {
  if (!Number.isInteger(mealPlanId)) return null;
  const { data: row } = await db
    .from("meal_plans")
    .select("id, day, meal_type, recipe_id, done, week_start")
    .eq("id", mealPlanId)
    .eq("user_id", userId)
    .maybeSingle();
  if (!row) return null;
  const [{ data: profile }, content, { data: week }] = await Promise.all([
    db.from("profiles").select(PROFILE_FOR_ENGINE).eq("id", userId).maybeSingle(),
    loadEngineContent(db),
    db.from("meal_plans").select("recipe_id, day, week_start").eq("user_id", userId).gte("day", addDays(row.day, -14)).lte("day", addDays(row.day, 7)),
  ]);
  if (!profile) return null;
  const used = new Map<string, number>();
  for (const m of (week ?? []).filter((x) => x.week_start === row.week_start)) used.set(m.recipe_id, (used.get(m.recipe_id) ?? 0) + 1);
  // Receitas das últimas 2 semanas (e das próximas do plano) aparecem por último nas trocas.
  const recent = new Set((week ?? []).map((m) => m.recipe_id));
  const sameDay = (week ?? []).filter((m) => m.day === row.day).map((m) => m.recipe_id);
  const current = content.recipes.find((r) => r.id === row.recipe_id);
  return { row, db, content, profile: toEngineProfile(profile as never), used, sameDay, current, recent };
}

export type MealSwapContext = NonNullable<Awaited<ReturnType<typeof mealSwapContext>>>;

/** Alternativas válidas para a refeição (as primeiras `limit`, das mais parecidas para as menos). */
export function mealSwapOptions(ctx: MealSwapContext, limit = 3): EngineRecipe[] {
  if (!ctx.current || ctx.row.done) return [];
  return swapAlternatives(ctx.content.recipes, ctx.profile, ctx.current, ctx.row.meal_type as MealType, ctx.used, ctx.sameDay, limit, ctx.recent);
}

export function isValidMealSwap(ctx: MealSwapContext, recipeId: string) {
  return mealSwapOptions(ctx, 50).some((r) => r.id === recipeId);
}

/** Treinos que podem substituir um treino do plano: publicados e adequados às limitações dela. */
export async function workoutSwapContext(userId: string, workoutPlanId: number, db: SupabaseClient = createServiceClient()) {
  if (!Number.isInteger(workoutPlanId)) return null;
  const { data: row } = await db
    .from("workout_plans")
    .select("id, day, workout_id, done, week_start")
    .eq("id", workoutPlanId)
    .eq("user_id", userId)
    .maybeSingle();
  if (!row) return null;
  const [{ data: profile }, content, { data: sameDay }] = await Promise.all([
    db.from("profiles").select(PROFILE_FOR_ENGINE).eq("id", userId).maybeSingle(),
    loadEngineContent(db),
    db.from("workout_plans").select("workout_id").eq("user_id", userId).eq("day", row.day),
  ]);
  if (!profile) return null;
  const p = toEngineProfile(profile as never);
  const taken = new Set((sameDay ?? []).map((w) => w.workout_id));
  const options: EngineWorkout[] = content.workouts.filter((w) => !taken.has(w.id) && w.unsuitableFor.every((l) => !p.limitations.includes(l)));
  return { row, db, options };
}

export function isValidWorkoutSwap(ctx: NonNullable<Awaited<ReturnType<typeof workoutSwapContext>>>, workoutId: string) {
  return !ctx.row.done && ctx.options.some((w) => w.id === workoutId);
}
