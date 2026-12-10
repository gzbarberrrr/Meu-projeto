/**
 * Conquistas (secção 9.9): no máximo 8, ligadas a hábitos reais. Calculadas só a partir dos
 * registos dela; nada de pontos, rankings ou conquistas sociais.
 */
import { addDays, weekStart } from "@/lib/dates";

export const ACHIEVEMENT_IDS = [
  "first_week",
  "strength_10",
  "checkins_30",
  "protein_5_days",
  "first_doctor_export",
  "breathing_7",
  "walk_week",
  "four_weeks",
] as const;
export type AchievementId = (typeof ACHIEVEMENT_IDS)[number];

export interface AchievementData {
  /** Dias (AAAA-MM-DD) com registo diário. */
  checkinDates: string[];
  /** Treinos feitos, com a categoria. */
  doneWorkouts: { day: string; category: string }[];
  /** Proteína comida e meta de cada dia (só dias com meta). */
  protein: { date: string; eaten: number; target: number }[];
  /** Já exportou o PDF para o médico. */
  doctorExport: boolean;
}

/** Maior sequência de dias seguidos num conjunto de datas. */
export function longestStreak(dates: Iterable<string>): number {
  const set = new Set(dates);
  let best = 0;
  for (const d of set) {
    if (set.has(addDays(d, -1))) continue; // não é o início de uma sequência
    let n = 1;
    while (set.has(addDays(d, n))) n++;
    best = Math.max(best, n);
  }
  return best;
}

/** Uma semana (segunda a domingo) com registo em todos os dias. */
function hasFullWeek(dates: string[]): boolean {
  const perWeek = new Map<string, number>();
  for (const d of new Set(dates)) perWeek.set(weekStart(d), (perWeek.get(weekStart(d)) ?? 0) + 1);
  return [...perWeek.values()].some((n) => n >= 7);
}

/** Pelo menos um registo em cada uma de 4 semanas seguidas. */
function hasFourWeeks(dates: string[]): boolean {
  const weeks = new Set(dates.map(weekStart));
  return [...weeks].some((w) => [1, 2, 3].every((i) => weeks.has(addDays(w, 7 * i))));
}

export function earnedAchievements(data: AchievementData): AchievementId[] {
  const out: AchievementId[] = [];
  const count = (category: string) => data.doneWorkouts.filter((w) => w.category === category).length;
  const checkins = new Set(data.checkinDates);

  if (hasFullWeek(data.checkinDates)) out.push("first_week");
  if (count("strength") >= 10) out.push("strength_10");
  if (checkins.size >= 30) out.push("checkins_30");
  if (longestStreak(data.protein.filter((p) => p.target > 0 && p.eaten >= p.target).map((p) => p.date)) >= 5) out.push("protein_5_days");
  if (data.doctorExport) out.push("first_doctor_export");
  if (count("breathing") >= 7) out.push("breathing_7");
  if (longestStreak(data.doneWorkouts.filter((w) => w.category === "walking_low_impact").map((w) => w.day)) >= 7) out.push("walk_week");
  if (hasFourWeeks(data.checkinDates)) out.push("four_weeks");
  return out;
}
