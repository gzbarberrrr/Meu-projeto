import { z } from "zod";
import { canChooseWeightLoss } from "@/lib/nutrition/targets";

export const PHASES = ["perimenopause", "menopause", "postmenopause", "surgical_or_treatment", "unknown"] as const;
export const SYMPTOMS = [
  "hot_flashes",
  "night_sweats",
  "insomnia",
  "brain_fog",
  "anxiety",
  "irritability",
  "fatigue",
  "joint_pain",
  "belly_weight",
  "bloating",
  "low_libido",
  "dryness",
] as const;
export const HRT = ["yes", "no", "considering", "prefer_not_to_say"] as const;
export const GOALS = ["lose_weight", "more_energy", "sleep_better", "strength_and_bones", "manage_symptoms"] as const;
export const ACTIVITY = ["sedentary", "light", "moderate", "active", "very_active"] as const;
export const STRENGTH = ["never", "sometimes", "regularly"] as const;
export const LIMITATIONS = ["knees", "back", "shoulders", "pelvic_floor"] as const;
export const RESTRICTIONS = ["vegetarian", "lactose_free", "gluten_free", "fish_free"] as const;
export const COOKING = ["min_15", "min_30", "enjoys_cooking"] as const;

export type Symptom = (typeof SYMPTOMS)[number];

export const MIN_AGE = 18;
export const MAX_AGE = 99;

export const quizAnswersSchema = z.object({
  age: z.number().int().min(MIN_AGE).max(MAX_AGE).optional(),
  phase: z.enum(PHASES).optional(),
  symptoms: z.array(z.enum(SYMPTOMS)).max(SYMPTOMS.length).optional(),
  /** true quando escolheu "nenhum destes". */
  noSymptoms: z.boolean().optional(),
  mainSymptom: z.enum(SYMPTOMS).optional(),
  hrt: z.enum(HRT).optional(),
  heightCm: z.number().min(120).max(220).optional(),
  weightKg: z.number().min(30).max(300).optional(),
  goal: z.enum(GOALS).optional(),
  sleep: z.number().int().min(1).max(5).optional(),
  activity: z.enum(ACTIVITY).optional(),
  strength: z.enum(STRENGTH).optional(),
  limitations: z.array(z.enum(LIMITATIONS)).optional(),
  restrictions: z.array(z.enum(RESTRICTIONS)).optional(),
  dislikes: z.array(z.string().trim().min(1).max(40)).max(20).optional(),
  cookingTime: z.enum(COOKING).optional(),
});

export type QuizAnswers = z.infer<typeof quizAnswersSchema>;

export const STEP_IDS = [
  "age",
  "phase",
  "symptoms",
  "mainSymptom",
  "validation",
  "hrt",
  "body",
  "goal",
  "sleep",
  "activity",
  "strength",
  "limitations",
  "food",
  "cooking",
  "preparing",
  "email",
] as const;

export type StepId = (typeof STEP_IDS)[number];

/** Ecrãs sem pergunta (não contam como resposta em falta). */
export const INFO_STEPS: StepId[] = ["validation", "preparing"];

/** Passos visíveis: a pergunta do sintoma principal só aparece com 2 ou mais sintomas. */
export function visibleSteps(answers: QuizAnswers): StepId[] {
  return STEP_IDS.filter((id) => id !== "mainSymptom" || (answers.symptoms?.length ?? 0) >= 2);
}

export function isStepComplete(step: StepId, a: QuizAnswers): boolean {
  switch (step) {
    case "age":
      return a.age !== undefined;
    case "phase":
      return a.phase !== undefined;
    case "symptoms":
      return (a.symptoms?.length ?? 0) > 0 || a.noSymptoms === true;
    case "mainSymptom":
      return a.mainSymptom !== undefined && (a.symptoms ?? []).includes(a.mainSymptom);
    case "hrt":
      return a.hrt !== undefined;
    case "body":
      return a.heightCm !== undefined && a.weightKg !== undefined;
    case "goal":
      return a.goal !== undefined && (a.goal !== "lose_weight" || isWeightLossAllowed(a));
    case "sleep":
      return a.sleep !== undefined;
    case "activity":
      return a.activity !== undefined;
    case "strength":
      return a.strength !== undefined;
    case "limitations":
      return a.limitations !== undefined;
    case "food":
      return a.restrictions !== undefined;
    case "cooking":
      return a.cookingTime !== undefined;
    case "validation":
    case "preparing":
    case "email":
      return true;
  }
}

export function isWeightLossAllowed(a: QuizAnswers) {
  if (a.heightCm === undefined || a.weightKg === undefined) return true;
  return canChooseWeightLoss(a.weightKg, a.heightCm);
}

/** Respostas completas para gerar o plano (antes do ecrã do email). */
export function isQuizComplete(a: QuizAnswers) {
  return visibleSteps(a).every((s) => s === "email" || isStepComplete(s, a));
}

/** Aplica uma alteração e mantém as respostas coerentes entre si. */
export function updateAnswers(prev: QuizAnswers, patch: Partial<QuizAnswers>): QuizAnswers {
  const next = { ...prev, ...patch };
  if (patch.symptoms) {
    next.noSymptoms = patch.symptoms.length === 0 ? next.noSymptoms : false;
    if (patch.symptoms.length === 1) next.mainSymptom = patch.symptoms[0];
    else if (next.mainSymptom && !patch.symptoms.includes(next.mainSymptom)) next.mainSymptom = undefined;
  }
  if (patch.noSymptoms) {
    next.symptoms = [];
    next.mainSymptom = undefined;
  }
  if ((patch.heightCm !== undefined || patch.weightKg !== undefined) && next.goal === "lose_weight" && !isWeightLossAllowed(next)) {
    next.goal = undefined;
  }
  return next;
}

/** Os 3 sintomas a destacar no resultado: o principal primeiro. */
export function topSymptoms(a: QuizAnswers, n = 3): Symptom[] {
  const list = a.symptoms ?? [];
  const ordered = a.mainSymptom ? [a.mainSymptom, ...list.filter((s) => s !== a.mainSymptom)] : list;
  return ordered.slice(0, n);
}

/** Frases do ecrã "a preparar o teu plano", ligadas às respostas (chaves de tradução). */
export function preparingPhrases(a: QuizAnswers): string[] {
  const keys: string[] = [];
  const s = a.symptoms ?? [];
  if ((a.sleep ?? 5) <= 3 || s.includes("insomnia") || s.includes("night_sweats")) keys.push("sleepDinner");
  if (s.includes("hot_flashes")) keys.push("hotFlashes");
  if (a.limitations?.includes("knees")) keys.push("knees");
  if (a.limitations?.includes("pelvic_floor")) keys.push("pelvicFloor");
  if (a.restrictions?.includes("vegetarian")) keys.push("vegetarian");
  if (a.goal === "strength_and_bones" || a.goal === "lose_weight") keys.push("protein");
  keys.push("strength", "firstDay");
  return [...new Set(keys)].slice(0, 4);
}
