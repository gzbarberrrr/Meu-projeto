import { planRules as R } from "@/config/plan-rules";
import { addDays, daysBetween } from "@/lib/dates";

export type MealType = "breakfast" | "morning_snack" | "lunch" | "afternoon_snack" | "dinner";

export interface EngineRecipe {
  id: string;
  slug: string;
  mealTypes: string[];
  kcal: number;
  proteinG: number;
  prepMinutes: number;
  suitableFor: string[];
  benefits: string[];
  helpsSymptoms: string[];
  regions: string[];
  /** Nomes dos ingredientes e títulos (todas as línguas), para filtrar os alimentos a evitar. */
  searchText: string[];
}

export interface EngineWorkout {
  id: string;
  slug: string;
  category: string;
  level: string;
  durationMinutes: number;
  lowEnergyFriendly: boolean;
  unsuitableFor: string[];
}

export interface EngineProfile {
  region: "PT" | "BR";
  restrictions: string[];
  foodsToAvoid: string[];
  goal: string | null;
  mainSymptom: string | null;
  symptoms: string[];
  cookingTime: string | null;
  limitations: string[];
  strengthExperience: string | null;
}

export interface DayMeals {
  date: string;
  meals: { mealType: MealType; recipeId: string }[];
  kcal: number;
  proteinG: number;
  withinTolerance: boolean;
}

const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .trim();

/** Hash estável (FNV-1a) para desempates determinísticos. */
export function stableHash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** 1. Filtra por restrições, região, alimentos a evitar e (se possível) tempo para cozinhar. */
export function eligibleRecipes(recipes: EngineRecipe[], p: EngineProfile): EngineRecipe[] {
  const avoid = p.foodsToAvoid.map(norm).filter((a) => a.length >= 3);
  const base = recipes.filter(
    (r) =>
      p.restrictions.every((x) => r.suitableFor.includes(x)) &&
      r.regions.includes(p.region) &&
      !avoid.some((a) => r.searchText.some((t) => norm(t).includes(a))),
  );
  const maxMin = R.cookingMaxMinutes[p.cookingTime ?? "enjoys_cooking"] ?? 90;
  const quick = base.filter((r) => r.prepMinutes <= maxMin);
  // Tempo é preferência: se ficar sem opções para alguma refeição principal, aceita receitas mais longas nessa refeição.
  const allowed = new Set<string>();
  for (const m of [...R.mainMeals, ...R.snacks]) {
    const q = quick.filter((r) => r.mealTypes.includes(m));
    for (const r of q.length >= 2 ? q : base.filter((x) => x.mealTypes.includes(m))) allowed.add(r.id);
  }
  return base.filter((r) => allowed.has(r.id));
}

/** 2. Prioriza o sintoma principal e o objetivo. */
export function scoreRecipe(r: EngineRecipe, p: EngineProfile, meal: MealType): number {
  let s = 0;
  if (p.mainSymptom && r.helpsSymptoms.includes(p.mainSymptom)) s += 3;
  s += p.symptoms.filter((x) => x !== p.mainSymptom && r.helpsSymptoms.includes(x)).length;
  s += (R.goalBenefits[p.goal ?? ""] ?? []).filter((b) => r.benefits.includes(b)).length * 1.5;
  if (meal === "dinner" && p.symptoms.some((x) => (R.eveningSymptoms as readonly string[]).includes(x))) {
    if (r.benefits.includes("light_dinner_for_sleep")) s += 2;
    if (r.benefits.includes("no_spicy")) s += 1;
  }
  if (r.benefits.includes("high_protein")) s += 0.5;
  return s;
}

/** Histórico: id da receita → último dia em que entrou no plano (AAAA-MM-DD). */
export type RecipeHistory = Map<string, string>;

function candidates(
  pool: EngineRecipe[],
  meal: MealType,
  p: EngineProfile,
  used: Map<string, number>,
  k: number,
  seed: string,
  date: string,
  history: RecipeHistory,
) {
  const window = R.noRepeatDays[meal] ?? 7;
  const since = (r: EngineRecipe) => {
    const last = history.get(r.id);
    return last && last <= date ? daysBetween(last, date) : Infinity;
  };
  const forMeal = pool.filter((r) => r.mealTypes.includes(meal) && (used.get(r.id) ?? 0) < R.maxRepeatsPerWeek);
  const fresh = forMeal.filter((r) => since(r) >= window);
  // Nunca repetir dentro da janela; só se faltarem opções é que volta às mais antigas, com penalização.
  const list = fresh.length >= R.minFreshCandidates ? fresh : forMeal;
  return list
    .map((r) => {
      const d = since(r);
      const recency = d >= window ? 0 : ((window - d) / window) * 4;
      return { r, score: scoreRecipe(r, p, meal) - (used.get(r.id) ?? 0) * 0.75 - recency, tie: stableHash(`${seed}:${meal}:${r.id}`) };
    })
    .sort((a, b) => b.score - a.score || a.tie - b.tie)
    .slice(0, k);
}

/** 3. Monta um dia: 3 refeições principais + 0 a 2 lanches, a somar a meta (±5%) e a atingir a proteína. */
export function planDay(
  pool: EngineRecipe[],
  p: EngineProfile,
  target: { kcal: number; proteinG: number },
  used: Map<string, number>,
  seed: string,
  date = "",
  history: RecipeHistory = new Map(),
): Omit<DayMeals, "date"> {
  type C = { r: EngineRecipe; score: number };
  const mains = R.mainMeals.map((m) => ({ meal: m as MealType, list: candidates(pool, m, p, used, R.candidatesPerMeal, seed, date, history) as C[] })).filter((x) => x.list.length);
  const snackOptions: { meal: MealType; c: C }[] = R.snacks.flatMap((m) =>
    (candidates(pool, m, p, used, R.candidatesPerSnack, seed, date, history) as C[]).map((c) => ({ meal: m as MealType, c })),
  );
  // Combinações de lanches: nenhum, 1, ou 2 (um de manhã e um à tarde, ou dois diferentes à tarde se não houver da manhã).
  const snackCombos: { meal: MealType; c: C }[][] = [[]];
  for (let i = 0; i < snackOptions.length; i++) {
    snackCombos.push([snackOptions[i]]);
    for (let j = i + 1; j < snackOptions.length; j++) {
      const a = snackOptions[i];
      const b = snackOptions[j];
      if (a.c.r.id !== b.c.r.id && a.meal !== b.meal) snackCombos.push([a, b]);
    }
  }

  type Best = { cost: number; picks: { meal: MealType; c: C }[]; kcal: number; protein: number };
  const state: { best: Best | null } = { best: null };
  const pick: { meal: MealType; c: C }[] = [];
  const recurse = (i: number, kcal: number, protein: number, score: number) => {
    if (i === mains.length) {
      for (const combo of snackCombos) {
        if (combo.some((s) => pick.some((x) => x.c.r.id === s.c.r.id))) continue;
        const k = kcal + combo.reduce((t, s) => t + s.c.r.kcal, 0);
        const pr = protein + combo.reduce((t, s) => t + s.c.r.proteinG, 0);
        const sc = score + combo.reduce((t, s) => t + s.c.score, 0);
        const kErr = Math.abs(k - target.kcal) / target.kcal;
        const pShort = Math.max(0, target.proteinG * R.proteinMinFraction - pr) / target.proteinG;
        const cost = Math.max(0, kErr - R.kcalTolerance) * 50 + kErr * 2 + pShort * 30 - sc * 0.03 + combo.length * 0.01;
        if (!state.best || cost < state.best.cost - 1e-9) state.best = { cost, picks: [...pick, ...combo], kcal: k, protein: pr };
      }
      return;
    }
    for (const c of mains[i].list) {
      if (pick.some((x) => x.c.r.id === c.r.id)) continue;
      pick.push({ meal: mains[i].meal, c });
      recurse(i + 1, kcal + c.r.kcal, protein + c.r.proteinG, score + c.score);
      pick.pop();
    }
  };
  recurse(0, 0, 0, 0);
  const b = state.best;
  if (!b) return { meals: [], kcal: 0, proteinG: 0, withinTolerance: false };
  const order: MealType[] = ["breakfast", "morning_snack", "lunch", "afternoon_snack", "dinner"];
  return {
    meals: b.picks.map((x) => ({ mealType: x.meal, recipeId: x.c.r.id })).sort((x, y) => order.indexOf(x.mealType) - order.indexOf(y.mealType)),
    kcal: Math.round(b.kcal),
    proteinG: Math.round(b.protein * 10) / 10,
    withinTolerance: Math.abs(b.kcal - target.kcal) / target.kcal <= R.kcalTolerance && b.protein >= target.proteinG * R.proteinMinFraction,
  };
}

/**
 * 4. Semana completa: varia (sem repetir almoços e jantares durante 14 dias, pequenos-almoços durante 6)
 * e é determinística. `history` traz o que entrou nos planos das semanas anteriores, para a variedade
 * continuar de semana para semana.
 */
export function planWeekMeals(
  recipes: EngineRecipe[],
  p: EngineProfile,
  target: { kcal: number; proteinG: number },
  dates: string[],
  seed: string,
  history: RecipeHistory = new Map(),
): DayMeals[] {
  const pool = eligibleRecipes(recipes, p);
  const used = new Map<string, number>();
  const last: RecipeHistory = new Map(history);
  return dates.map((date) => {
    const day = planDay(pool, p, target, used, `${seed}:${date}`, date, last);
    for (const m of day.meals) {
      used.set(m.recipeId, (used.get(m.recipeId) ?? 0) + 1);
      last.set(m.recipeId, date);
    }
    return { date, ...day };
  });
}

/** Troca: alternativas equivalentes para a mesma refeição (calorias ±15%, proteína ≥ 80%). */
export function swapAlternatives(
  recipes: EngineRecipe[],
  p: EngineProfile,
  current: EngineRecipe,
  meal: MealType,
  usedThisWeek: Map<string, number>,
  excludeIds: string[] = [],
  limit = 3,
  recentIds: Set<string> = new Set(),
): EngineRecipe[] {
  const pool = eligibleRecipes(recipes, p);
  return pool
    .filter(
      (r) =>
        r.id !== current.id &&
        !excludeIds.includes(r.id) &&
        r.mealTypes.includes(meal) &&
        (usedThisWeek.get(r.id) ?? 0) < R.maxRepeatsPerWeek &&
        Math.abs(r.kcal - current.kcal) <= current.kcal * 0.15 &&
        r.proteinG >= current.proteinG * 0.8,
    )
    .sort((a, b) => Number(recentIds.has(a.id)) - Number(recentIds.has(b.id)) || Math.abs(a.kcal - current.kcal) - Math.abs(b.kcal - current.kcal) || scoreRecipe(b, p, meal) - scoreRecipe(a, p, meal) || a.slug.localeCompare(b.slug))
    .slice(0, limit);
}

/** 5. Treinos da semana: força 2–3×, caminhada todos os dias, mobilidade 2×, adaptado às limitações. */
export function planWeekWorkouts(workouts: EngineWorkout[], p: EngineProfile, weekStart: string, seed: string, history: Map<string, string> = new Map()) {
  // Treinos feitos ou planeados há pouco tempo vão para o fim da fila: a semana não repete a anterior.
  const recent = (w: EngineWorkout) => {
    const last = history.get(w.id);
    return last && daysBetween(last, weekStart) < R.workoutNoRepeatDays ? 1 : 0;
  };
  const W = R.workouts;
  const levels = W.levels[p.strengthExperience ?? "never"] ?? W.levels.never;
  const fits = (w: EngineWorkout) => w.unsuitableFor.every((l) => !p.limitations.includes(l));
  const byCat = (cat: string, preferMinutes: number[], levelFilter = true) =>
    workouts
      .filter((w) => w.category === cat && fits(w) && (!levelFilter || levels.includes(w.level)))
      .sort((a, b) => {
        const pa = preferMinutes.indexOf(a.durationMinutes);
        const pb = preferMinutes.indexOf(b.durationMinutes);
        return (pa < 0 ? 99 : pa) - (pb < 0 ? 99 : pb) || recent(a) - recent(b) || levels.indexOf(b.level) - levels.indexOf(a.level) || stableHash(`${seed}:${a.id}`) - stableHash(`${seed}:${b.id}`);
      });

  const strength = byCat("strength", [20, 30, 10]);
  const walking = byCat("walking_low_impact", [20, 30, 10], false);
  const mobility = byCat("mobility", [10, 20], false);
  const pelvic = byCat("pelvic_floor", [10, 5], false);
  const breathing = byCat("breathing", [5, 10], false);
  const rotate = <T,>(list: T[], i: number) => (list.length ? list[i % list.length] : null);

  const out: { date: string; workoutId: string; category: string }[] = [];
  const add = (day: number, w: EngineWorkout | null) => {
    if (w) out.push({ date: addDays(weekStart, day), workoutId: w.id, category: w.category });
  };
  (W.strengthDays[p.strengthExperience ?? "never"] ?? W.strengthDays.never).forEach((d, i) => add(d, rotate(strength, i)));
  if (W.walkingEveryDay) for (let d = 0; d < 7; d++) add(d, rotate(walking, d));
  W.mobilityDays.forEach((d, i) => add(d, rotate(mobility, i)));
  if (p.limitations.includes("pelvic_floor") || p.symptoms.includes("dryness")) W.pelvicFloorDays.forEach((d, i) => add(d, rotate(pelvic, i)));
  if (p.symptoms.some((s) => (W.breathingSymptoms as readonly string[]).includes(s))) W.breathingDays.forEach((d, i) => add(d, rotate(breathing, i)));

  // Sem repetir o mesmo treino no mesmo dia.
  const seen = new Set<string>();
  return out.filter((x) => (seen.has(`${x.date}:${x.workoutId}`) ? false : (seen.add(`${x.date}:${x.workoutId}`), true))).sort((a, b) => a.date.localeCompare(b.date));
}

/** Treino suave para o "dia sem energia". */
export function lowEnergyWorkout(workouts: EngineWorkout[], p: EngineProfile): EngineWorkout | null {
  return (
    workouts
      .filter((w) => w.lowEnergyFriendly && w.unsuitableFor.every((l) => !p.limitations.includes(l)))
      .sort((a, b) => Math.abs(a.durationMinutes - 10) - Math.abs(b.durationMinutes - 10) || a.slug.localeCompare(b.slug))[0] ?? null
  );
}
