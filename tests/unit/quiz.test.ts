import { describe, expect, it } from "vitest";
import { isQuizComplete, isStepComplete, preparingPhrases, topSymptoms, updateAnswers, visibleSteps, type QuizAnswers } from "@/lib/quiz/definition";

const full: QuizAnswers = {
  age: 49,
  phase: "perimenopause",
  symptoms: ["hot_flashes", "insomnia", "belly_weight"],
  mainSymptom: "insomnia",
  hrt: "no",
  heightCm: 163,
  weightKg: 74,
  goal: "lose_weight",
  sleep: 2,
  activity: "light",
  strength: "never",
  limitations: ["knees"],
  restrictions: [],
  cookingTime: "min_30",
};

describe("quiz", () => {
  it("16 passos; o sintoma principal só aparece com 2+ sintomas", () => {
    expect(visibleSteps(full)).toHaveLength(16);
    expect(visibleSteps({ ...full, symptoms: ["fatigue"] })).not.toContain("mainSymptom");
  });

  it("um só sintoma passa a ser o principal; 'nenhum' limpa a lista", () => {
    expect(updateAnswers({}, { symptoms: ["fatigue"] }).mainSymptom).toBe("fatigue");
    const none = updateAnswers(full, { noSymptoms: true });
    expect(none.symptoms).toEqual([]);
    expect(none.mainSymptom).toBeUndefined();
    expect(isStepComplete("symptoms", none)).toBe(true);
  });

  it("IMC < 20 bloqueia 'perder peso' (e limpa a escolha se o peso mudar)", () => {
    const thin = updateAnswers(full, { weightKg: 50 });
    expect(thin.goal).toBeUndefined();
    expect(isStepComplete("goal", { ...thin, goal: "lose_weight" })).toBe(false);
    expect(isStepComplete("goal", { ...thin, goal: "strength_and_bones" })).toBe(true);
  });

  it("quiz completo e sintomas a destacar", () => {
    expect(isQuizComplete(full)).toBe(true);
    expect(isQuizComplete({ ...full, cookingTime: undefined })).toBe(false);
    expect(topSymptoms(full)).toEqual(["insomnia", "hot_flashes", "belly_weight"]);
  });

  it("frases do ecrã de preparação seguem as respostas", () => {
    const phrases = preparingPhrases(full);
    expect(phrases).toContain("sleepDinner");
    expect(phrases).toContain("knees");
    expect(phrases.length).toBeLessThanOrEqual(4);
  });
});

import { pickPreviewDay, type PreviewRecipe, type PreviewWorkout } from "@/lib/quiz/preview";

describe("pré-visualização do dia", () => {
  const r = (slug: string, meal: string, extra: Partial<PreviewRecipe> = {}): PreviewRecipe => ({
    id: slug, slug, title: { "pt-PT": slug }, image_url: `/${slug}.jpg`, meal_types: [meal], kcal: 400, protein_g: 25,
    prep_minutes: 10, suitable_for: [], benefits: [], helps_symptoms: [], regions: ["PT", "BR"], ...extra,
  });
  const w = (slug: string, unsuitable: string[] = []): PreviewWorkout => ({
    id: slug, slug, title: { "pt-PT": slug }, image_url: "/w.jpg", category: "strength", duration_minutes: 20, unsuitable_for: unsuitable,
  });

  it("respeita restrições e limitações e prioriza o sintoma principal", () => {
    const recipes = [
      r("jantar-picante", "dinner"),
      r("jantar-leve", "dinner", { helps_symptoms: ["insomnia"] }),
      r("almoco-peixe", "lunch"),
      r("almoco-veg", "lunch", { suitable_for: ["vegetarian"] }),
    ];
    const out = pickPreviewDay(recipes, [w("saltos", ["knees"]), w("sem-impacto")], { mainSymptom: "insomnia", restrictions: [], limitations: ["knees"] }, "PT");
    expect(out.meals.find((m) => m.meal === "dinner")?.recipe.slug).toBe("jantar-leve");
    expect(out.workout?.slug).toBe("sem-impacto");
    const veg = pickPreviewDay(recipes, [], { restrictions: ["vegetarian"] }, "PT");
    expect(veg.meals.map((m) => m.recipe.slug)).toEqual(["almoco-veg"]);
  });

  it("sem conteúdos publicados, não inventa nada", () => {
    expect(pickPreviewDay([], [], {}, "PT")).toEqual({ meals: [], workout: null });
  });
});
