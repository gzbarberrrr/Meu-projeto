import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { macroDeviation, validateContent, MACRO_TOLERANCE } from "@/lib/content/validate";
import { planWeekMeals, planWeekWorkouts, type EngineProfile, type EngineRecipe, type EngineWorkout } from "@/lib/plans/engine";

const raw = JSON.parse(readFileSync(join(process.cwd(), "content/biblioteca.json"), "utf8"));
type R = { slug: string; meal_types: string[]; kcal: number; protein_g: number; carbs_g: number; fat_g: number; prep_minutes: number; suitable_for: string[]; benefits: string[]; helps_symptoms: string[]; regions: string[]; image_url: string; title: Record<string, string>; instructions: Record<string, string[]>; ingredients: { name: Record<string, string> }[] };
type W = { slug: string; category: string; level: string; duration_minutes: number; low_energy_friendly: boolean; unsuitable_for: string[]; image_url: string; title: Record<string, string> };
const recipes = raw.recipes as R[];
const workouts = raw.workouts as W[];

export const engineRecipes: EngineRecipe[] = recipes.map((r) => ({
  id: r.slug, slug: r.slug, mealTypes: r.meal_types, kcal: r.kcal, proteinG: r.protein_g, prepMinutes: r.prep_minutes,
  suitableFor: r.suitable_for, benefits: r.benefits, helpsSymptoms: r.helps_symptoms, regions: r.regions,
  searchText: [...Object.values(r.title), ...r.ingredients.flatMap((i) => Object.values(i.name))],
}));
export const engineWorkouts: EngineWorkout[] = workouts.map((w) => ({
  id: w.slug, slug: w.slug, category: w.category, level: w.level, durationMinutes: w.duration_minutes,
  lowEnergyFriendly: w.low_energy_friendly, unsuitableFor: w.unsuitable_for,
}));

describe("biblioteca de receitas e treinos", () => {
  it("passa a validação de importação, sem erros de linguagem", () => {
    const res = validateContent(raw, { publish: false });
    expect(res.errors).toEqual([]);
  });

  it("tem pelo menos 120 receitas e 40 treinos, cada um com imagem própria", () => {
    expect(recipes.length).toBeGreaterThanOrEqual(120);
    expect(workouts.length).toBeGreaterThanOrEqual(40);
    const images = [...recipes.map((r) => r.image_url), ...workouts.map((w) => w.image_url)];
    expect(new Set(images).size).toBe(images.length);
    for (const img of images) expect(existsSync(join(process.cwd(), "public", img)), img).toBe(true);
  });

  it("as kcal batem com os macros", () => {
    for (const r of recipes) expect(macroDeviation(r), r.slug).toBeLessThanOrEqual(MACRO_TOLERANCE);
  });

  it("a versão do Brasil não tem formas de Portugal", () => {
    const pt = /\b(teu|tua|consegues|podes|lume|tabuleiro|tacho|junta|mexe|deixa|coze|põe|faz|tosta|aquece|numa|num|curgete|brócolos|requeijão|pequeno-almoço)\b|-te\b/i;
    for (const r of recipes) for (const s of [r.title["pt-BR"], ...r.instructions["pt-BR"]]) expect(s, r.slug).not.toMatch(pt);
  });

  it("há variedade suficiente para cada refeição e restrição", () => {
    for (const restriction of [[], ["vegetarian"], ["lactose_free"], ["gluten_free"], ["fish_free"]]) {
      for (const meal of ["breakfast", "lunch", "dinner"]) {
        const n = recipes.filter((r) => r.meal_types.includes(meal) && restriction.every((x) => r.suitable_for.includes(x))).length;
        expect(n, `${meal} ${restriction.join(",")}`).toBeGreaterThanOrEqual(meal === "breakfast" && restriction.length ? 5 : 8);
      }
    }
  });

  it("um plano de duas semanas cumpre as metas e não repete o almoço nem o jantar", () => {
    const p: EngineProfile = { region: "PT", restrictions: [], foodsToAvoid: [], goal: "more_energy", mainSymptom: "insomnia", symptoms: ["insomnia", "fatigue"], cookingTime: "min_30", limitations: [], strengthExperience: "never" };
    const dates = Array.from({ length: 7 }, (_, i) => `2027-01-${String(4 + i).padStart(2, "0")}`);
    const week = planWeekMeals(engineRecipes, p, { kcal: 1650, proteinG: 100 }, dates, "u1");
    expect(week.every((d) => d.withinTolerance)).toBe(true);
    const mains = week.flatMap((d) => d.meals.filter((m) => m.mealType === "lunch" || m.mealType === "dinner").map((m) => m.recipeId));
    expect(new Set(mains).size).toBe(mains.length);
    const w = planWeekWorkouts(engineWorkouts, p, dates[0], "u1:2027-01-04");
    expect(w.length).toBeGreaterThanOrEqual(9);
  });

  it("de semana para semana continua sem repetir: almoços e jantares diferentes durante 14 dias", () => {
    const p: EngineProfile = { region: "PT", restrictions: [], foodsToAvoid: [], goal: "lose_weight", mainSymptom: "hot_flashes", symptoms: ["hot_flashes"], cookingTime: "min_30", limitations: [], strengthExperience: "sometimes" };
    const w1 = Array.from({ length: 7 }, (_, i) => `2027-01-${String(4 + i).padStart(2, "0")}`);
    const w2 = Array.from({ length: 7 }, (_, i) => `2027-01-${String(11 + i).padStart(2, "0")}`);
    const target = { kcal: 1600, proteinG: 100 };
    const first = planWeekMeals(engineRecipes, p, target, w1, "u2");
    const history = new Map<string, string>();
    for (const d of first) for (const m of d.meals) history.set(m.recipeId, d.date);
    const second = planWeekMeals(engineRecipes, p, target, w2, "u2", history);
    const mains = (plan: typeof first) => plan.flatMap((d) => d.meals.filter((m) => m.mealType === "lunch" || m.mealType === "dinner").map((m) => m.recipeId));
    const all = [...mains(first), ...mains(second)];
    expect(new Set(all).size).toBe(all.length);
    expect(second.every((d) => d.withinTolerance)).toBe(true);
    // Pequenos-almoços: nunca dois dias seguidos iguais.
    const bf = [...first, ...second].map((d) => d.meals.find((m) => m.mealType === "breakfast")!.recipeId);
    for (let i = 1; i < bf.length; i++) expect(bf[i]).not.toBe(bf[i - 1]);

    const t1 = planWeekWorkouts(engineWorkouts, p, w1[0], "u2:w1");
    const wh = new Map(t1.map((x) => [x.workoutId, x.date]));
    const t2 = planWeekWorkouts(engineWorkouts, p, w2[0], "u2:w2", wh);
    const strength = (t: typeof t1) => t.filter((x) => x.category === "strength").map((x) => x.workoutId);
    expect(strength(t2).some((id) => strength(t1).includes(id))).toBe(false);
  });
});
