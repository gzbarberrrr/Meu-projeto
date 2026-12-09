import { nutritionRules as R, RULES_VERSION, type ActivityLevel, type Goal } from "@/config/nutrition-rules";

export interface TargetsInput {
  ageYears: number;
  heightCm: number;
  weightKg: number;
  activityLevel: ActivityLevel;
  goal: Goal;
}

export interface Targets {
  kcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG: number;
  calciumMg: number;
  waterMl: number;
  steps: number;
  rulesVersion: string;
  /** Objetivo efetivamente usado (pode diferir do pedido se "perder peso" estiver bloqueado). */
  effectiveGoal: Goal;
  /** Dados para explicar o cálculo à utilizadora. */
  explanation: {
    bmi: number;
    bmr: number;
    tdee: number;
    activityFactor: number;
    deficitPct: number;
    proteinPerKg: number;
    weightLossBlocked: boolean;
    hitMinimum: boolean;
  };
}

export function bmi(weightKg: number, heightCm: number) {
  const m = heightCm / 100;
  return weightKg / (m * m);
}

export function canChooseWeightLoss(weightKg: number, heightCm: number) {
  return bmi(weightKg, heightCm) >= R.minBmiForWeightLoss;
}

/** Metabolismo basal (Mifflin-St Jeor, mulher). */
export function bmrMifflinStJeor(weightKg: number, heightCm: number, ageYears: number) {
  return 10 * weightKg + 6.25 * heightCm - 5 * ageYears - 161;
}

const roundTo = (value: number, step: number) => Math.round(value / step) * step;

/**
 * FONTE ÚNICA DE VERDADE das metas diárias. Todos os ecrãs leem o resultado guardado
 * em daily_targets; nenhum ecrã recalcula por conta própria.
 */
export function calculateTargets(input: TargetsInput): Targets {
  const { ageYears, heightCm, weightKg, activityLevel } = input;
  if (!(ageYears >= 18 && heightCm >= 120 && heightCm <= 220 && weightKg >= 30 && weightKg <= 300)) {
    throw new RangeError("Dados fora dos limites para calcular metas.");
  }

  const bodyMassIndex = bmi(weightKg, heightCm);
  const weightLossBlocked = input.goal === "lose_weight" && bodyMassIndex < R.minBmiForWeightLoss;
  const goal: Goal = weightLossBlocked ? "strength_and_bones" : input.goal;

  const bmr = bmrMifflinStJeor(weightKg, heightCm, ageYears);
  const activityFactor = R.activityFactors[activityLevel];
  const tdee = bmr * activityFactor;

  const deficitPct = goal === "lose_weight" ? R.weightLossDeficit : 0;
  const rawKcal = tdee * (1 - deficitPct);
  const hitMinimum = rawKcal < R.minKcal;
  const kcal = Math.max(R.minKcal, roundTo(rawKcal, 10));

  const proteinPerKg = Math.min(R.proteinPerKgRange[1], Math.max(R.proteinPerKgRange[0], R.proteinPerKg[goal]));
  const proteinG = Math.round(weightKg * proteinPerKg);

  let fatG = Math.round((kcal * R.fatPct) / 9);
  let carbsG = Math.round((kcal - proteinG * 4 - fatG * 9) / 4);
  if (carbsG < R.minCarbsG) {
    fatG = Math.round((kcal * R.minFatPct) / 9);
    carbsG = Math.max(0, Math.round((kcal - proteinG * 4 - fatG * 9) / 4));
  }

  const fiberG = Math.max(R.minFiberG, Math.round((kcal / 1000) * R.fiberPer1000Kcal));
  const calciumMg = ageYears >= 51 ? R.calciumMg.from51 : R.calciumMg.under51;
  const waterMl = Math.min(R.waterMlRange[1], Math.max(R.waterMlRange[0], roundTo(weightKg * R.waterMlPerKg, 100)));

  return {
    kcal,
    proteinG,
    carbsG,
    fatG,
    fiberG,
    calciumMg,
    waterMl,
    steps: R.steps[activityLevel],
    rulesVersion: RULES_VERSION,
    effectiveGoal: goal,
    explanation: {
      bmi: Math.round(bodyMassIndex * 10) / 10,
      bmr: Math.round(bmr),
      tdee: Math.round(tdee),
      activityFactor,
      deficitPct,
      proteinPerKg,
      weightLossBlocked,
      hitMinimum,
    },
  };
}
