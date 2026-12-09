import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { EngineRecipe, EngineWorkout } from "@/lib/plans/engine";

type Localized = Record<string, string> | null;

/** Conteúdo PUBLICADO para o motor (nunca exemplos nem rascunhos). */
export async function loadEngineContent(db: SupabaseClient): Promise<{ recipes: EngineRecipe[]; workouts: EngineWorkout[] }> {
  const [{ data: recipes }, { data: ingredients }, { data: workouts }] = await Promise.all([
    db
      .from("recipes")
      .select("id, slug, title, meal_types, kcal, protein_g, prep_minutes, suitable_for, benefits, helps_symptoms, regions")
      .eq("published", true)
      .eq("is_sample", false),
    db.from("recipe_ingredients").select("recipe_id, name"),
    db
      .from("workouts")
      .select("id, slug, category, level, duration_minutes, low_energy_friendly, unsuitable_for")
      .eq("published", true)
      .eq("is_sample", false),
  ]);
  const names = new Map<string, string[]>();
  for (const i of ingredients ?? []) {
    const list = names.get(i.recipe_id) ?? [];
    list.push(...Object.values((i.name as Localized) ?? {}));
    names.set(i.recipe_id, list);
  }
  return {
    recipes: (recipes ?? []).map((r) => ({
      id: r.id,
      slug: r.slug,
      mealTypes: r.meal_types,
      kcal: r.kcal,
      proteinG: Number(r.protein_g),
      prepMinutes: r.prep_minutes,
      suitableFor: r.suitable_for,
      benefits: r.benefits,
      helpsSymptoms: r.helps_symptoms,
      regions: r.regions,
      searchText: [...Object.values((r.title as Localized) ?? {}), ...(names.get(r.id) ?? [])],
    })),
    workouts: (workouts ?? []).map((w) => ({
      id: w.id,
      slug: w.slug,
      category: w.category,
      level: w.level,
      durationMinutes: w.duration_minutes,
      lowEnergyFriendly: w.low_energy_friendly,
      unsuitableFor: w.unsuitable_for,
    })),
  };
}
