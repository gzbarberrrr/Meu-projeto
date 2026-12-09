/**
 * Regras nutricionais da NutriPhase. Este ficheiro existe para a nutricionista parceira
 * validar e ajustar os números sem mexer no código que os usa (src/lib/nutrition/targets.ts).
 * Mudar qualquer valor: atualizar também RULES_VERSION (fica guardado em daily_targets).
 */
export const RULES_VERSION = "2026-12-v1";

export const nutritionRules = {
  /** Mínimo absoluto de calorias por dia. Nunca descer daqui. */
  minKcal: 1300,

  /** Fator de atividade sobre o metabolismo basal (Mifflin-St Jeor). */
  activityFactors: {
    sedentary: 1.2,
    light: 1.375,
    moderate: 1.55,
    active: 1.725,
    very_active: 1.9,
  },

  /** Défice para "perder peso": moderado, entre 15% e 20%. */
  weightLossDeficit: 0.175,
  weightLossDeficitRange: [0.15, 0.2] as const,

  /** Abaixo deste IMC o objetivo "perder peso" fica bloqueado. */
  minBmiForWeightLoss: 20,

  /** Proteína em g por kg de peso corporal (intervalo permitido: 1,2 a 1,6). */
  proteinPerKg: {
    lose_weight: 1.6,
    strength_and_bones: 1.5,
    more_energy: 1.3,
    sleep_better: 1.3,
    manage_symptoms: 1.3,
  },
  proteinPerKgRange: [1.2, 1.6] as const,

  /** Gordura em percentagem das calorias; pode descer até ao mínimo para manter hidratos suficientes. */
  fatPct: 0.3,
  minFatPct: 0.25,
  /** Hidratos mínimos em gramas (antes de descer a gordura). */
  minCarbsG: 100,

  /** Fibra: o maior entre o mínimo e 14 g por 1.000 kcal. */
  minFiberG: 25,
  fiberPer1000Kcal: 14,

  /** Cálcio (mg/dia) por idade. */
  calciumMg: { under51: 1000, from51: 1200 },

  /** Água: ml por kg, com limites. */
  waterMlPerKg: 30,
  waterMlRange: [1500, 3000] as const,

  /** Passos diários sugeridos por nível de atividade. */
  steps: {
    sedentary: 6000,
    light: 7000,
    moderate: 8000,
    active: 9000,
    very_active: 10000,
  },
} as const;

export type ActivityLevel = keyof typeof nutritionRules.activityFactors;
export type Goal = keyof typeof nutritionRules.proteinPerKg;
