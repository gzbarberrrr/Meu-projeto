import type { QuizAnswers } from "./definition";

export interface PreviewRecipe {
  id: string;
  slug: string;
  title: Record<string, string>;
  image_url: string;
  meal_types: string[];
  kcal: number;
  protein_g: number;
  prep_minutes: number;
  suitable_for: string[];
  benefits: string[];
  helps_symptoms: string[];
  regions: string[];
}

export interface PreviewWorkout {
  id: string;
  slug: string;
  title: Record<string, string>;
  image_url: string;
  category: string;
  duration_minutes: number;
  unsuitable_for: string[];
}

export const PREVIEW_MEALS = ["breakfast", "lunch", "afternoon_snack", "dinner"] as const;

const COOKING_MAX_MIN: Record<string, number> = { min_15: 15, min_30: 30, enjoys_cooking: 90 };

/**
 * Escolhe 1 dia de exemplo a partir das receitas publicadas, respeitando as restrições,
 * a região e o tempo para cozinhar, e dando prioridade ao sintoma principal.
 * Devolve só as refeições para as quais existe receita real (nunca inventa).
 */
export function pickPreviewDay(recipes: PreviewRecipe[], workouts: PreviewWorkout[], a: QuizAnswers, region: "PT" | "BR") {
  const restrictions = a.restrictions ?? [];
  const maxMin = COOKING_MAX_MIN[a.cookingTime ?? "enjoys_cooking"];
  const fits = (r: PreviewRecipe) =>
    restrictions.every((x) => r.suitable_for.includes(x)) && r.regions.includes(region) && r.prep_minutes <= maxMin;
  const score = (r: PreviewRecipe) =>
    (a.mainSymptom && r.helps_symptoms.includes(a.mainSymptom) ? 3 : 0) +
    (a.symptoms ?? []).filter((s) => r.helps_symptoms.includes(s)).length +
    (r.benefits.includes("high_protein") ? 1 : 0);

  const used = new Set<string>();
  const meals = PREVIEW_MEALS.flatMap((meal) => {
    const best = recipes
      .filter((r) => r.meal_types.includes(meal) && fits(r) && !used.has(r.id))
      .sort((x, y) => score(y) - score(x) || x.slug.localeCompare(y.slug))[0];
    if (!best) return [];
    used.add(best.id);
    return [{ meal, recipe: best }];
  });

  const limitations = a.limitations ?? [];
  const workout =
    workouts
      .filter((w) => w.unsuitable_for.every((l) => !limitations.includes(l as never)))
      .sort((x, y) => Number(y.category === "strength") - Number(x.category === "strength") || x.duration_minutes - y.duration_minutes)[0] ?? null;

  return { meals, workout };
}
