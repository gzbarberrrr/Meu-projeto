import { z } from "zod";

/**
 * Alimentos de uma refeição registada (por fotografia ou à mão). Os valores da fotografia são
 * sempre uma estimativa: ela confirma ou corrige antes de gravar.
 */
export const foodItemSchema = z.object({
  name: z.string().trim().min(1).max(80),
  portion: z.string().trim().max(60).default(""),
  // No registo à mão, ela pode não saber os valores: ficam vazios (nunca inventados).
  grams: z.number().min(0).max(2000).nullable(),
  kcal: z.number().min(0).max(3000).nullable(),
  proteinG: z.number().min(0).max(300).nullable(),
  carbsG: z.number().min(0).max(500).nullable(),
  fatG: z.number().min(0).max(300).nullable(),
});
export type FoodItem = z.infer<typeof foodItemSchema>;

export const mealEstimateSchema = z.object({
  foods: z.array(foodItemSchema).min(1).max(20),
  confidence: z.enum(["low", "medium", "high"]),
  note: z.string().max(300).nullable(),
});
export type MealEstimate = z.infer<typeof mealEstimateSchema>;

const round1 = (n: number) => Math.round(n * 10) / 10;
const clamp = (n: number, max: number) => (Number.isFinite(n) ? Math.min(max, Math.max(0, n)) : 0);

/** Arredonda e limita valores fora do razoável (a estimativa nunca é gravada sem ela ver). */
export function sanitizeEstimate(e: {
  foods: { name: string; portion?: string; grams: number; kcal: number; proteinG: number; carbsG: number; fatG: number }[];
  confidence: MealEstimate["confidence"];
  note: string | null;
}): MealEstimate {
  return {
    foods: e.foods.slice(0, 20).map((f) => ({
      name: String(f.name ?? "").trim().slice(0, 80),
      portion: String(f.portion ?? "").trim().slice(0, 60),
      grams: Math.round(clamp(f.grams, 2000)),
      kcal: Math.round(clamp(f.kcal, 3000)),
      proteinG: round1(clamp(f.proteinG, 300)),
      carbsG: round1(clamp(f.carbsG, 500)),
      fatG: round1(clamp(f.fatG, 300)),
    })),
    confidence: e.confidence,
    note: e.note ? e.note.trim().slice(0, 300) || null : null,
  };
}

/** Totais da refeição. Um valor que nenhum alimento tem fica null (não conta como zero). */
export function mealTotals(foods: Pick<FoodItem, "kcal" | "proteinG" | "carbsG" | "fatG">[]) {
  const sum = (k: "kcal" | "proteinG" | "carbsG" | "fatG") => {
    const known = foods.map((f) => f[k]).filter((v): v is number => typeof v === "number" && Number.isFinite(v));
    return known.length ? known.reduce((a, b) => a + b, 0) : null;
  };
  const r = (v: number | null, f: (n: number) => number) => (v == null ? null : f(v));
  return { kcal: r(sum("kcal"), Math.round), proteinG: r(sum("proteinG"), round1), carbsG: r(sum("carbsG"), round1), fatG: r(sum("fatG"), round1) };
}

export const MEAL_LOG_TYPES = ["breakfast", "morning_snack", "lunch", "afternoon_snack", "dinner"] as const;

/** O que ela grava (depois de confirmar). */
export const mealLogInputSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  mealType: z.enum(MEAL_LOG_TYPES).nullable(),
  source: z.enum(["photo", "manual"]),
  foods: z.array(foodItemSchema).min(1).max(20),
});
export type MealLogInput = z.input<typeof mealLogInputSchema>;
