import { addDays } from "@/lib/dates";

/**
 * "Ligações descobertas": padrões simples nos registos dela, calculados em código (sem IA).
 * Só aparecem com pelo menos 14 dias de registos, com dias suficientes em cada grupo e com
 * uma diferença que valha a pena mostrar. São padrões, não diagnósticos.
 */

export interface InsightDay {
  date: string;
  sleep: number | null;
  energy: number | null;
  mood: string | null;
  symptoms: string[];
  hotFlashes: number | null;
  alcohol: boolean | null;
  caffeine: boolean | null;
  /** Fez um treino de força neste dia. */
  strength: boolean;
  /** Fez algum treino neste dia. */
  moved: boolean;
}

export type CorrelationKey =
  | "alcohol_hot_flashes"
  | "alcohol_sleep"
  | "caffeine_sleep"
  | "strength_sleep"
  | "movement_energy"
  | "movement_mood";

export interface Correlation {
  key: CorrelationKey;
  /** Média nos dias com o hábito e nos outros dias. */
  withAvg: number;
  withoutAvg: number;
  withDays: number;
  withoutDays: number;
  /** "higher" = o valor sobe com o hábito. */
  direction: "higher" | "lower";
  /** Diferença normalizada (para ordenar). */
  strength: number;
}

export const MIN_DAYS = 14;
export const MIN_GROUP = 4;

const MOOD_SCORE: Record<string, number> = { very_low: 1, low: 2, okay: 3, good: 4, great: 5 };

interface Rule {
  key: CorrelationKey;
  exposure: (d: InsightDay) => boolean | null;
  /** Resultado no dia seguinte (0) ou no mesmo dia (1)? */
  nextDay: boolean;
  outcome: (d: InsightDay) => number | null;
  /** Diferença mínima para contar e escala (para normalizar). */
  minDiff: number;
  scale: number;
}

const hotFlashValue = (d: InsightDay) => (d.hotFlashes != null ? d.hotFlashes : d.symptoms.includes("hot_flashes") ? 1 : 0);

const RULES: Rule[] = [
  { key: "alcohol_hot_flashes", exposure: (d) => d.alcohol, nextDay: true, outcome: hotFlashValue, minDiff: 1, scale: 3 },
  { key: "alcohol_sleep", exposure: (d) => d.alcohol, nextDay: true, outcome: (d) => d.sleep, minDiff: 0.5, scale: 4 },
  { key: "caffeine_sleep", exposure: (d) => d.caffeine, nextDay: true, outcome: (d) => d.sleep, minDiff: 0.5, scale: 4 },
  { key: "strength_sleep", exposure: (d) => d.strength, nextDay: true, outcome: (d) => d.sleep, minDiff: 0.5, scale: 4 },
  { key: "movement_energy", exposure: (d) => d.moved, nextDay: false, outcome: (d) => d.energy, minDiff: 0.5, scale: 4 },
  { key: "movement_mood", exposure: (d) => d.moved, nextDay: false, outcome: (d) => (d.mood ? (MOOD_SCORE[d.mood] ?? null) : null), minDiff: 0.5, scale: 4 },
];

const avg = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
const round1 = (n: number) => Math.round(n * 10) / 10;

export function findCorrelations(days: InsightDay[], max = 3): Correlation[] {
  const logged = days.filter((d) => d.sleep != null || d.energy != null || d.mood != null);
  if (logged.length < MIN_DAYS) return [];
  const byDate = new Map(days.map((d) => [d.date, d]));
  const out: Correlation[] = [];
  for (const rule of RULES) {
    const yes: number[] = [];
    const no: number[] = [];
    for (const d of days) {
      const exposed = rule.exposure(d);
      if (exposed == null) continue;
      const target = rule.nextDay ? byDate.get(addDays(d.date, 1)) : d;
      if (!target) continue;
      const v = rule.outcome(target);
      if (v == null) continue;
      (exposed ? yes : no).push(v);
    }
    if (yes.length < MIN_GROUP || no.length < MIN_GROUP) continue;
    const diff = avg(yes) - avg(no);
    if (Math.abs(diff) < rule.minDiff) continue;
    out.push({
      key: rule.key,
      withAvg: round1(avg(yes)),
      withoutAvg: round1(avg(no)),
      withDays: yes.length,
      withoutDays: no.length,
      direction: diff > 0 ? "higher" : "lower",
      strength: Math.abs(diff) / rule.scale,
    });
  }
  return out.sort((a, b) => b.strength - a.strength).slice(0, max);
}
