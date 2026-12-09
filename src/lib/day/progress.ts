/** Progresso do dia: soma o que foi marcado como feito. Uma só função para todos os ecrãs. */

export interface PlannedMeal {
  id: number;
  mealType: string;
  done: boolean;
  recipe: {
    id: string;
    slug: string;
    title: string;
    kcal: number;
    proteinG: number;
    imageUrl: string | null;
    prepMinutes: number;
    carbsG?: number;
    fatG?: number;
    benefits?: string[];
    portions?: string;
  };
}

export interface PlannedWorkout {
  id: number;
  done: boolean;
  actualMinutes: number | null;
  workout: { id: string; slug: string; title: string; durationMinutes: number; imageUrl: string | null; category?: string };
}

export interface LoggedMeal {
  kcal: number | null;
  proteinG: number | null;
  confirmed: boolean;
}

export interface DayProgress {
  kcal: number;
  proteinG: number;
  waterMl: number;
  movementMinutes: number;
}

/** Ordem das refeições ao longo do dia. */
export const MEAL_ORDER = ["breakfast", "morning_snack", "lunch", "afternoon_snack", "dinner"] as const;

export function computeProgress(meals: PlannedMeal[], logs: LoggedMeal[], workouts: PlannedWorkout[], waterMl: number): DayProgress {
  const doneMeals = meals.filter((m) => m.done);
  const confirmedLogs = logs.filter((l) => l.confirmed);
  return {
    kcal: Math.round(doneMeals.reduce((s, m) => s + m.recipe.kcal, 0) + confirmedLogs.reduce((s, l) => s + (l.kcal ?? 0), 0)),
    proteinG: Math.round(doneMeals.reduce((s, m) => s + m.recipe.proteinG, 0) + confirmedLogs.reduce((s, l) => s + (l.proteinG ?? 0), 0)),
    waterMl: Math.max(0, waterMl),
    movementMinutes: workouts.filter((w) => w.done).reduce((s, w) => s + (w.actualMinutes ?? w.workout.durationMinutes), 0),
  };
}

/** Minutos de movimento intencional por dia (anel "movimento"). */
export const MOVEMENT_TARGET_MINUTES = 20;

export function ratio(value: number, target: number) {
  if (!target || target <= 0) return 0;
  return Math.max(0, Math.min(1, value / target));
}
