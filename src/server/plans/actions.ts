"use server";

import { awardAchievements } from "@/server/achievements";
import { createServiceClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth/session";
import { weekStart } from "@/lib/dates";
import { lowEnergyWorkout } from "@/lib/plans/engine";
import { getAppProfile, profileToday } from "@/server/app/profile";
import { loadEngineContent } from "./content";
import { PROFILE_FOR_ENGINE, toEngineProfile } from "./generate";
import { isValidMealSwap, isValidWorkoutSwap, mealSwapContext, mealSwapOptions, workoutSwapContext } from "./swap";

export interface SwapOption {
  id: string;
  slug: string;
  title: string;
  kcal: number;
  proteinG: number;
  prepMinutes: number;
  imageUrl: string | null;
}

/** Alternativas equivalentes para "Trocar" (secção 9.3). Só receitas publicadas e adequadas a ela. */
export async function getSwapOptions(mealPlanId: number, locale: string): Promise<SwapOption[]> {
  const { user } = await getCurrentUser();
  if (!user) return [];
  const ctx = await mealSwapContext(user.id, mealPlanId);
  if (!ctx) return [];
  const alts = mealSwapOptions(ctx);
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
  const { user } = await getCurrentUser();
  if (!user || typeof recipeId !== "string") return { ok: false };
  const ctx = await mealSwapContext(user.id, mealPlanId);
  if (!ctx || !isValidMealSwap(ctx, recipeId)) return { ok: false };
  const { error } = await ctx.db.from("meal_plans").update({ recipe_id: recipeId }).eq("id", mealPlanId).eq("user_id", user.id);
  return { ok: !error };
}

/** Troca de treino (proposta pelo assistente), só depois da confirmação dela. */
export async function swapWorkout(workoutPlanId: number, workoutId: string): Promise<{ ok: boolean }> {
  const { user } = await getCurrentUser();
  if (!user || typeof workoutId !== "string") return { ok: false };
  const ctx = await workoutSwapContext(user.id, workoutPlanId);
  if (!ctx || !isValidWorkoutSwap(ctx, workoutId)) return { ok: false };
  const { error } = await ctx.db.from("workout_plans").update({ workout_id: workoutId }).eq("id", workoutPlanId).eq("user_id", user.id);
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
  if (!error) await awardAchievements(user.id, today);
  return { ok: !error };
}
