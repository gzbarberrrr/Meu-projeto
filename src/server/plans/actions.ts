"use server";

import { createClient, createServiceClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth/session";
import { weekStart } from "@/lib/dates";
import { lowEnergyWorkout, swapAlternatives, type MealType } from "@/lib/plans/engine";
import { getAppProfile, profileToday } from "@/server/app/profile";
import { loadEngineContent } from "./content";
import { PROFILE_FOR_ENGINE, toEngineProfile } from "./generate";

export interface SwapOption {
  id: string;
  slug: string;
  title: string;
  kcal: number;
  proteinG: number;
  prepMinutes: number;
  imageUrl: string | null;
}

async function context(mealPlanId: number) {
  const { user } = await getCurrentUser();
  if (!user || !Number.isInteger(mealPlanId)) return null;
  const supabase = await createClient();
  const { data: row } = await supabase.from("meal_plans").select("id, day, meal_type, recipe_id, done, week_start").eq("id", mealPlanId).eq("user_id", user.id).maybeSingle();
  if (!row) return null;
  const db = createServiceClient();
  const [{ data: profile }, content, { data: week }] = await Promise.all([
    db.from("profiles").select(PROFILE_FOR_ENGINE).eq("id", user.id).maybeSingle(),
    loadEngineContent(db),
    db.from("meal_plans").select("recipe_id, day").eq("user_id", user.id).eq("week_start", row.week_start),
  ]);
  if (!profile) return null;
  const used = new Map<string, number>();
  for (const m of week ?? []) used.set(m.recipe_id, (used.get(m.recipe_id) ?? 0) + 1);
  const sameDay = (week ?? []).filter((m) => m.day === row.day).map((m) => m.recipe_id);
  const current = content.recipes.find((r) => r.id === row.recipe_id);
  return { user, row, db, content, profile: toEngineProfile(profile as never), used, sameDay, current };
}

/** Alternativas equivalentes para "Trocar" (secção 9.3). Só receitas publicadas e adequadas a ela. */
export async function getSwapOptions(mealPlanId: number, locale: string): Promise<SwapOption[]> {
  const ctx = await context(mealPlanId);
  if (!ctx?.current || ctx.row.done) return [];
  const alts = swapAlternatives(ctx.content.recipes, ctx.profile, ctx.current, ctx.row.meal_type as MealType, ctx.used, ctx.sameDay);
  if (!alts.length) return [];
  const { data } = await ctx.db.from("recipes").select("id, slug, title, image_url").in("id", alts.map((a) => a.id));
  const meta = new Map((data ?? []).map((r) => [r.id, r]));
  return alts.map((a) => {
    const m = meta.get(a.id);
    const title = (m?.title as Record<string, string> | undefined) ?? {};
    return { id: a.id, slug: a.slug, title: title[locale] ?? title["pt-PT"] ?? a.slug, kcal: a.kcal, proteinG: a.proteinG, prepMinutes: a.prepMinutes, imageUrl: m?.image_url ?? null };
  });
}

/** Grava a troca, só depois da escolha dela e só para uma das alternativas válidas. */
export async function swapMeal(mealPlanId: number, recipeId: string): Promise<{ ok: boolean }> {
  const ctx = await context(mealPlanId);
  if (!ctx?.current || ctx.row.done) return { ok: false };
  const valid = swapAlternatives(ctx.content.recipes, ctx.profile, ctx.current, ctx.row.meal_type as MealType, ctx.used, ctx.sameDay, 50);
  if (!valid.some((r) => r.id === recipeId)) return { ok: false };
  const { error } = await ctx.db.from("meal_plans").update({ recipe_id: recipeId }).eq("id", mealPlanId).eq("user_id", ctx.user.id);
  return { ok: !error };
}

/** "Dia sem energia": troca o treino de força de hoje por um treino suave de 10 minutos. */
export async function lowEnergyDay(): Promise<{ ok: boolean; slug?: string }> {
  const { user } = await getCurrentUser();
  if (!user) return { ok: false };
  const profile = await getAppProfile();
  const today = profileToday(profile);
  const db = createServiceClient();
  const [{ data: p }, content, { data: todays }] = await Promise.all([
    db.from("profiles").select(PROFILE_FOR_ENGINE).eq("id", user.id).maybeSingle(),
    loadEngineContent(db),
    db.from("workout_plans").select("id, workout_id, done").eq("user_id", user.id).eq("day", today),
  ]);
  if (!p) return { ok: false };
  const gentle = lowEnergyWorkout(content.workouts, toEngineProfile(p as never));
  if (!gentle) return { ok: false };
  const intense = new Set(content.workouts.filter((w) => w.category === "strength" && !w.lowEnergyFriendly).map((w) => w.id));
  const toRemove = (todays ?? []).filter((w) => !w.done && intense.has(w.workout_id)).map((w) => w.id);
  if (toRemove.length) await db.from("workout_plans").delete().in("id", toRemove).eq("user_id", user.id);
  await db
    .from("workout_plans")
    .upsert({ user_id: user.id, week_start: weekStart(today), day: today, workout_id: gentle.id }, { onConflict: "user_id,day,workout_id", ignoreDuplicates: true });
  return { ok: true, slug: gentle.slug };
}

/** Fim de um treino: marca como feito (se não estava no plano de hoje, junta-o). */
export async function completeWorkout(workoutId: string, minutes: number): Promise<{ ok: boolean }> {
  const { user } = await getCurrentUser();
  if (!user || typeof workoutId !== "string" || !Number.isFinite(minutes)) return { ok: false };
  const profile = await getAppProfile();
  const today = profileToday(profile);
  const db = createServiceClient();
  const { data: w } = await db.from("workouts").select("id").eq("id", workoutId).eq("published", true).maybeSingle();
  if (!w) return { ok: false };
  const actual = Math.max(1, Math.min(300, Math.round(minutes)));
  const { error } = await db
    .from("workout_plans")
    .upsert(
      { user_id: user.id, week_start: weekStart(today), day: today, workout_id: workoutId, done: true, actual_minutes: actual },
      { onConflict: "user_id,day,workout_id" },
    );
  return { ok: !error };
}
