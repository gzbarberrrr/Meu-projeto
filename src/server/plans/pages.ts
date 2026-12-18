import "server-only";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { buildShoppingList, ingredientsForRegion, type IngredientRow } from "@/lib/plans/shopping";
import type { Locale } from "@/i18n/routing";

type Localized = Record<string, string> | null;
const pick = (v: Localized, locale: Locale) => (v ? (v[locale] ?? v["pt-PT"] ?? "") : "");
const steps = (v: unknown, locale: Locale): string[] => {
  if (!v || typeof v !== "object") return [];
  const raw = (v as Record<string, unknown>)[locale] ?? (v as Record<string, unknown>)["pt-PT"];
  if (Array.isArray(raw)) return raw.filter((s): s is string => typeof s === "string" && s.trim() !== "");
  if (typeof raw === "string") return raw.split(/\n+/).map((s) => s.trim()).filter(Boolean);
  return [];
};

/** Lista de compras das refeições ainda por fazer, de `from` a `to` (a semana dela). */
/** Refeições que se fazem para a casa toda; as outras (pequeno-almoço, lanches) são só dela. */
export const FAMILY_MEALS = new Set(["lunch", "dinner"]);

export const getShoppingList = cache(async (userId: string, from: string, to: string, locale: Locale, region: "PT" | "BR", household = 1) => {
  const supabase = await createClient();
  const people = Math.min(8, Math.max(1, Math.round(household)));
  const { data: plans } = await supabase
    .from("meal_plans")
    .select("recipe_id, meal_type, recipe:recipes (servings)")
    .eq("user_id", userId)
    .eq("done", false)
    .gte("day", from)
    .lte("day", to);
  const times = new Map<string, number>();
  const servings = new Map<string, number>();
  for (const p of (plans ?? []) as unknown as { recipe_id: string; meal_type: string; recipe: { servings: number } | null }[]) {
    // Cada vez que a receita aparece = uma dose por pessoa à mesa.
    times.set(p.recipe_id, (times.get(p.recipe_id) ?? 0) + (FAMILY_MEALS.has(p.meal_type) ? people : 1));
    servings.set(p.recipe_id, p.recipe?.servings ?? 1);
  }
  if (!times.size) return { sections: [], meals: 0 };
  const { data: rows } = await supabase
    .from("recipe_ingredients")
    .select("recipe_id, position, name, quantity, unit, region, supermarket_section")
    .in("recipe_id", [...times.keys()]);
  const ingredients: IngredientRow[] = (rows ?? []).map((r) => ({
    recipeId: r.recipe_id,
    position: r.position,
    name: (r.name ?? {}) as Record<string, string>,
    quantity: r.quantity == null ? null : Number(r.quantity),
    unit: r.unit,
    region: r.region as "PT" | "BR" | null,
    section: r.supermarket_section,
  }));
  const meals = (plans ?? []).length;
  return { sections: buildShoppingList(ingredients, times, servings, region, locale), meals };
});

export interface RecipeDetail {
  id: string;
  slug: string;
  title: string;
  summary: string;
  portions: string;
  steps: string[];
  kcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG: number;
  prepMinutes: number;
  servings: number;
  /** Almoço ou jantar: dá para fazer para a família. */
  familyMeal: boolean;
  benefits: string[];
  imageUrl: string | null;
  ingredients: { name: string; quantity: number | null; unit: string | null }[];
}

/** Uma receita publicada (nunca exemplos), com os ingredientes da região dela. */
export const getRecipe = cache(async (slug: string, locale: Locale, region: "PT" | "BR"): Promise<RecipeDetail | null> => {
  const supabase = await createClient();
  const { data: r } = await supabase
    .from("recipes")
    .select("id, slug, title, summary, portions, instructions, kcal, protein_g, carbs_g, fat_g, fiber_g, prep_minutes, servings, meal_types, benefits, image_url, regions")
    .eq("slug", slug)
    .eq("published", true)
    .eq("is_sample", false)
    .maybeSingle();
  if (!r) return null;
  const { data: rows } = await supabase
    .from("recipe_ingredients")
    .select("recipe_id, position, name, quantity, unit, region, supermarket_section")
    .eq("recipe_id", r.id);
  const ingredients = ingredientsForRegion(
    (rows ?? []).map((i) => ({
      recipeId: i.recipe_id,
      position: i.position,
      name: (i.name ?? {}) as Record<string, string>,
      quantity: i.quantity == null ? null : Number(i.quantity),
      unit: i.unit,
      region: i.region as "PT" | "BR" | null,
      section: i.supermarket_section,
    })),
    region,
  ).map((i) => ({ name: i.name[locale] ?? i.name["pt-PT"] ?? "", quantity: i.quantity, unit: i.unit }));
  return {
    id: r.id,
    slug: r.slug,
    title: pick(r.title as Localized, locale),
    summary: pick(r.summary as Localized, locale),
    portions: pick(r.portions as Localized, locale),
    steps: steps(r.instructions, locale),
    kcal: r.kcal,
    proteinG: Number(r.protein_g),
    carbsG: Number(r.carbs_g),
    fatG: Number(r.fat_g),
    fiberG: Number(r.fiber_g),
    prepMinutes: r.prep_minutes,
    servings: r.servings,
    familyMeal: ((r.meal_types ?? []) as string[]).some((m) => FAMILY_MEALS.has(m)),
    benefits: r.benefits ?? [],
    imageUrl: r.image_url,
    ingredients,
  };
});

export interface ExerciseStep {
  position: number;
  name: string;
  instructions: string;
  easier: string;
  harder: string;
  videoUrl: string | null;
  imageUrl: string | null;
  sets: number;
  reps: number | null;
  seconds: number | null;
  restSeconds: number;
}

export interface WorkoutDetail {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: string;
  level: string;
  durationMinutes: number;
  imageUrl: string | null;
  exercises: ExerciseStep[];
}

/** Um treino publicado (nunca exemplos), com os exercícios por ordem. */
export const getWorkout = cache(async (slug: string, locale: Locale): Promise<WorkoutDetail | null> => {
  const supabase = await createClient();
  const { data: w } = await supabase
    .from("workouts")
    .select("id, slug, title, description, category, level, duration_minutes, image_url")
    .eq("slug", slug)
    .eq("published", true)
    .eq("is_sample", false)
    .maybeSingle();
  if (!w) return null;
  const { data: rows } = await supabase
    .from("workout_exercises")
    .select("position, sets, reps, seconds, rest_seconds, exercise:exercises (name, instructions, easier_version, harder_version, video_url, image_url)")
    .eq("workout_id", w.id)
    .order("position");
  type Row = {
    position: number;
    sets: number | null;
    reps: number | null;
    seconds: number | null;
    rest_seconds: number | null;
    exercise: { name: Localized; instructions: Localized; easier_version: Localized; harder_version: Localized; video_url: string | null; image_url: string | null } | null;
  };
  const exercises = ((rows ?? []) as unknown as Row[])
    .filter((r) => r.exercise)
    .map((r) => ({
      position: r.position,
      name: pick(r.exercise!.name, locale),
      instructions: pick(r.exercise!.instructions, locale),
      easier: pick(r.exercise!.easier_version, locale),
      harder: pick(r.exercise!.harder_version, locale),
      videoUrl: r.exercise!.video_url,
      imageUrl: r.exercise!.image_url,
      sets: r.sets ?? 1,
      reps: r.reps,
      seconds: r.seconds,
      restSeconds: r.rest_seconds ?? 0,
    }));
  return {
    id: w.id,
    slug: w.slug,
    title: pick(w.title as Localized, locale),
    description: pick(w.description as Localized, locale),
    category: w.category,
    level: w.level,
    durationMinutes: w.duration_minutes,
    imageUrl: w.image_url,
    exercises,
  };
});
