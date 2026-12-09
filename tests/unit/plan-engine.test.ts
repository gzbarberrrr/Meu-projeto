import { describe, expect, it } from "vitest";
import { eligibleRecipes, lowEnergyWorkout, planWeekMeals, planWeekWorkouts, swapAlternatives, type EngineProfile, type EngineRecipe, type EngineWorkout } from "@/lib/plans/engine";
import { planRules } from "@/config/plan-rules";
import { addDays } from "@/lib/dates";

/** Catálogo sintético só para testar o motor (nunca vai para a base de dados nem é mostrado). */
function catalogue(n = 150): EngineRecipe[] {
  const meals: [string, number, number][] = [
    ["breakfast", 300, 20],
    ["lunch", 480, 32],
    ["dinner", 420, 28],
    ["morning_snack", 180, 10],
    ["afternoon_snack", 200, 12],
  ];
  return Array.from({ length: n }, (_, i) => {
    const [meal, kcal, prot] = meals[i % meals.length];
    const k = kcal + ((i * 37) % 160) - 60;
    return {
      id: `r${i}`,
      slug: `receita-${i}`,
      mealTypes: [meal],
      kcal: k,
      proteinG: prot + ((i * 13) % 14) - 4,
      prepMinutes: [10, 15, 25, 40][i % 4],
      suitableFor: [i % 3 === 0 ? "vegetarian" : "", i % 2 === 0 ? "lactose_free" : "", "fish_free"].filter(Boolean),
      benefits: [i % 4 === 0 ? "high_protein" : "fiber", i % 5 === 4 ? "light_dinner_for_sleep" : "bone_health"],
      helpsSymptoms: i % 7 === 0 ? ["hot_flashes"] : [],
      regions: i % 10 === 9 ? ["BR"] : ["PT", "BR"],
      searchText: [i % 11 === 0 ? "Coentros" : "Cebola", `Receita ${i}`],
    };
  });
}

const profile: EngineProfile = {
  region: "PT",
  restrictions: [],
  foodsToAvoid: [],
  goal: "more_energy",
  mainSymptom: "hot_flashes",
  symptoms: ["hot_flashes", "insomnia"],
  cookingTime: "enjoys_cooking",
  limitations: [],
  strengthExperience: "never",
};
const target = { kcal: 1650, proteinG: 95 };
const week = Array.from({ length: 7 }, (_, i) => addDays("2026-12-07", i));

describe("motor de planos: refeições", () => {
  const recipes = catalogue();
  const plan = planWeekMeals(recipes, profile, target, week, "ana");

  it("é determinístico", () => {
    expect(planWeekMeals(recipes, profile, target, week, "ana")).toEqual(plan);
  });

  it("3 a 5 refeições por dia, a somar a meta (±5%) e a atingir a proteína", () => {
    for (const d of plan) {
      expect(d.meals.length).toBeGreaterThanOrEqual(3);
      expect(d.meals.length).toBeLessThanOrEqual(5);
      expect(d.withinTolerance, d.date).toBe(true);
      expect(Math.abs(d.kcal - target.kcal) / target.kcal).toBeLessThanOrEqual(planRules.kcalTolerance);
      expect(d.proteinG).toBeGreaterThanOrEqual(target.proteinG * planRules.proteinMinFraction);
      for (const m of ["breakfast", "lunch", "dinner"]) expect(d.meals.some((x) => x.mealType === m)).toBe(true);
    }
  });

  it("a mesma receita no máximo 2 vezes por semana e nunca 2 vezes no mesmo dia", () => {
    const counts = new Map<string, number>();
    for (const d of plan) {
      const ids = d.meals.map((m) => m.recipeId);
      expect(new Set(ids).size).toBe(ids.length);
      for (const id of ids) counts.set(id, (counts.get(id) ?? 0) + 1);
    }
    expect(Math.max(...counts.values())).toBeLessThanOrEqual(planRules.maxRepeatsPerWeek);
  });

  it("cada receita serve para a refeição onde aparece", () => {
    const byId = new Map(recipes.map((r) => [r.id, r]));
    for (const d of plan) for (const m of d.meals) expect(byId.get(m.recipeId)!.mealTypes).toContain(m.mealType);
  });

  it("respeita restrições, região, alimentos a evitar e tempo para cozinhar", () => {
    const p: EngineProfile = { ...profile, restrictions: ["vegetarian"], foodsToAvoid: ["coentros"], cookingTime: "min_15" };
    const pool = eligibleRecipes(recipes, p);
    expect(pool.every((r) => r.suitableFor.includes("vegetarian") && r.regions.includes("PT") && !r.searchText.includes("Coentros"))).toBe(true);
    const veg = planWeekMeals(recipes, p, target, week, "ana");
    const byId = new Map(recipes.map((r) => [r.id, r]));
    for (const d of veg) for (const m of d.meals) expect(byId.get(m.recipeId)!.suitableFor).toContain("vegetarian");
    expect(pool.filter((r) => r.mealTypes.includes("lunch")).every((r) => r.prepMinutes <= 15)).toBe(true);
  });

  it("dá prioridade ao sintoma principal", () => {
    const helping = new Set(recipes.filter((r) => r.helpsSymptoms.includes("hot_flashes")).map((r) => r.id));
    const used = plan.flatMap((d) => d.meals.map((m) => m.recipeId)).filter((id) => helping.has(id)).length;
    const withoutSymptom = planWeekMeals(recipes, { ...profile, mainSymptom: null, symptoms: [] }, target, week, "ana")
      .flatMap((d) => d.meals.map((m) => m.recipeId))
      .filter((id) => helping.has(id)).length;
    expect(used).toBeGreaterThan(withoutSymptom);
  });

  it("sem receitas publicadas, não inventa nada", () => {
    expect(planWeekMeals([], profile, target, week, "ana").every((d) => d.meals.length === 0 && !d.withinTolerance)).toBe(true);
  });

  it("é rápido com 300 receitas", () => {
    const t0 = performance.now();
    planWeekMeals(catalogue(300), profile, target, week, "ana");
    expect(performance.now() - t0).toBeLessThan(3000);
  });

  it("troca: alternativas equivalentes (calorias ±15%, proteína ≥ 80%) da mesma refeição", () => {
    const current = recipes.find((r) => r.mealTypes.includes("lunch"))!;
    const alts = swapAlternatives(recipes, profile, current, "lunch", new Map());
    expect(alts.length).toBeGreaterThan(0);
    for (const a of alts) {
      expect(a.id).not.toBe(current.id);
      expect(a.mealTypes).toContain("lunch");
      expect(Math.abs(a.kcal - current.kcal)).toBeLessThanOrEqual(current.kcal * 0.15);
      expect(a.proteinG).toBeGreaterThanOrEqual(current.proteinG * 0.8);
    }
  });
});

describe("motor de planos: treinos", () => {
  const w = (id: string, category: string, extra: Partial<EngineWorkout> = {}): EngineWorkout => ({
    id,
    slug: id,
    category,
    level: "absolute_beginner",
    durationMinutes: 20,
    lowEnergyFriendly: false,
    unsuitableFor: [],
    ...extra,
  });
  const workouts = [
    w("forca-a", "strength"),
    w("forca-saltos", "strength", { unsuitableFor: ["knees", "pelvic_floor"] }),
    w("forca-intermedia", "strength", { level: "intermediate" }),
    w("caminhada", "walking_low_impact"),
    w("mobilidade", "mobility", { durationMinutes: 10 }),
    w("pelvico", "pelvic_floor", { durationMinutes: 10 }),
    w("respirar", "breathing", { durationMinutes: 5, lowEnergyFriendly: true }),
    w("suave", "strength", { durationMinutes: 10, lowEnergyFriendly: true }),
  ];

  it("força 2× (iniciante) ou 3× (regular), caminhada todos os dias, mobilidade 2×", () => {
    const plan = planWeekWorkouts(workouts, profile, "2026-12-07", "ana");
    const count = (cat: string) => plan.filter((x) => x.category === cat).length;
    expect(count("strength")).toBe(2);
    expect(count("walking_low_impact")).toBe(7);
    expect(count("mobility")).toBe(2);
    const regular = planWeekWorkouts(workouts, { ...profile, strengthExperience: "regularly" }, "2026-12-07", "ana");
    expect(regular.filter((x) => x.category === "strength").length).toBe(3);
  });

  it("adapta-se às limitações e ao nível (sem saltos com joelhos ou pavimento pélvico)", () => {
    const plan = planWeekWorkouts(workouts, { ...profile, limitations: ["knees"] }, "2026-12-07", "ana");
    expect(plan.some((x) => x.workoutId === "forca-saltos")).toBe(false);
    expect(plan.some((x) => x.workoutId === "forca-intermedia")).toBe(false);
    const pelvic = planWeekWorkouts(workouts, { ...profile, limitations: ["pelvic_floor"] }, "2026-12-07", "ana");
    expect(pelvic.filter((x) => x.category === "pelvic_floor").length).toBe(2);
    expect(pelvic.some((x) => x.workoutId === "forca-saltos")).toBe(false);
  });

  it("respiração para ansiedade e afrontamentos; dia sem energia com treino suave", () => {
    const plan = planWeekWorkouts(workouts, profile, "2026-12-07", "ana");
    expect(plan.filter((x) => x.category === "breathing").length).toBe(3);
    expect(planWeekWorkouts(workouts, { ...profile, symptoms: [] }, "2026-12-07", "ana").some((x) => x.category === "breathing")).toBe(false);
    expect(lowEnergyWorkout(workouts, profile)?.id).toBe("suave");
  });
});
