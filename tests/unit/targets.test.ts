import { describe, expect, it } from "vitest";
import { bmrMifflinStJeor, calculateTargets, canChooseWeightLoss } from "@/lib/nutrition/targets";
import { nutritionRules } from "@/config/nutrition-rules";

const ana = { ageYears: 49, heightCm: 163, weightKg: 74, activityLevel: "light", goal: "lose_weight" } as const;

describe("calculateTargets", () => {
  it("Mifflin-St Jeor (mulher)", () => {
    // 10*74 + 6.25*163 - 5*49 - 161 = 740 + 1018.75 - 245 - 161
    expect(bmrMifflinStJeor(74, 163, 49)).toBeCloseTo(1352.75);
  });

  it("perder peso: défice moderado sobre o gasto total", () => {
    const t = calculateTargets(ana);
    const tdee = 1352.75 * 1.375;
    expect(t.kcal).toBe(Math.round((tdee * (1 - 0.175)) / 10) * 10);
    expect(t.kcal / tdee).toBeGreaterThanOrEqual(0.79);
    expect(t.kcal / tdee).toBeLessThanOrEqual(0.86);
  });

  it("proteína entre 1,2 e 1,6 g por kg", () => {
    for (const goal of ["lose_weight", "more_energy", "sleep_better", "strength_and_bones", "manage_symptoms"] as const) {
      const t = calculateTargets({ ...ana, goal });
      expect(t.proteinG / ana.weightKg).toBeGreaterThanOrEqual(1.2 - 0.01);
      expect(t.proteinG / ana.weightKg).toBeLessThanOrEqual(1.6 + 0.01);
    }
  });

  it("nunca abaixo de 1.300 kcal", () => {
    const small = calculateTargets({ ageYears: 62, heightCm: 150, weightKg: 52, activityLevel: "sedentary", goal: "lose_weight" });
    expect(small.kcal).toBe(1300);
    expect(small.explanation.hitMinimum).toBe(true);
    // Varrimento: nenhuma combinação válida desce do mínimo.
    for (let w = 40; w <= 150; w += 5)
      for (let h = 145; h <= 185; h += 10)
        for (const a of [18, 40, 55, 80])
          for (const act of Object.keys(nutritionRules.activityFactors) as (keyof typeof nutritionRules.activityFactors)[])
            expect(calculateTargets({ ageYears: a, heightCm: h, weightKg: w, activityLevel: act, goal: "lose_weight" }).kcal).toBeGreaterThanOrEqual(1300);
  });

  it("IMC < 20: perder peso fica bloqueado e passa a força e energia, sem défice", () => {
    expect(canChooseWeightLoss(50, 165)).toBe(false);
    const t = calculateTargets({ ageYears: 50, heightCm: 165, weightKg: 50, activityLevel: "moderate", goal: "lose_weight" });
    expect(t.explanation.weightLossBlocked).toBe(true);
    expect(t.effectiveGoal).toBe("strength_and_bones");
    expect(t.explanation.deficitPct).toBe(0);
  });

  it("fibra ≥ 25 g, cálcio por idade, macros fecham com as calorias", () => {
    const t = calculateTargets(ana);
    expect(t.fiberG).toBeGreaterThanOrEqual(25);
    expect(t.calciumMg).toBe(1000);
    expect(calculateTargets({ ...ana, ageYears: 55 }).calciumMg).toBe(1200);
    const fromMacros = t.proteinG * 4 + t.carbsG * 4 + t.fatG * 9;
    expect(Math.abs(fromMacros - t.kcal)).toBeLessThanOrEqual(15);
  });

  it("recusa dados fora dos limites (ex.: menor)", () => {
    expect(() => calculateTargets({ ...ana, ageYears: 17 })).toThrow();
  });
});
