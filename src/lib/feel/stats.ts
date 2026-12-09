import { addDays } from "@/lib/dates";
import { CHECKIN_SYMPTOMS, type CheckinSymptom, type Mood } from "@/lib/checkin/schema";

export interface FeelCheckin {
  date: string;
  sleep: number | null;
  energy: number | null;
  mood: Mood | null;
  symptoms: string[];
  hot_flashes_count: number | null;
}

export const MOOD_SCORE: Record<Mood, number> = { very_low: 1, low: 2, okay: 3, good: 4, great: 5 };

export type Filter = "wellbeing" | CheckinSymptom;
export type DayState = "none" | "low" | "mid" | "high" | "symptomYes" | "symptomNo";

export function isFilter(v: unknown): v is Filter {
  return v === "wellbeing" || (CHECKIN_SYMPTOMS as readonly unknown[]).includes(v);
}

/** Bem-estar do dia (1 a 5): média de sono, energia e humor. */
export function wellbeing(c: FeelCheckin): number | null {
  const parts = [c.sleep, c.energy, c.mood ? MOOD_SCORE[c.mood] : null].filter((v): v is number => v != null);
  return parts.length ? parts.reduce((a, b) => a + b, 0) / parts.length : null;
}

export function dayState(c: FeelCheckin | undefined, filter: Filter): DayState {
  if (!c) return "none";
  if (filter !== "wellbeing") return c.symptoms.includes(filter) ? "symptomYes" : "symptomNo";
  const w = wellbeing(c);
  if (w == null) return "none";
  return w < 2.5 ? "low" : w < 3.5 ? "mid" : "high";
}

export type Metric = "sleep" | "energy" | "hotFlashes";

/** Uma série por dia (null quando não há registo), da mais antiga para a mais recente. */
export function series(checkins: FeelCheckin[], end: string, days: number, metric: Metric) {
  const byDate = new Map(checkins.map((c) => [c.date, c]));
  return Array.from({ length: days }, (_, i) => {
    const date = addDays(end, i - days + 1);
    const c = byDate.get(date);
    let value: number | null = null;
    if (c) {
      if (metric === "sleep") value = c.sleep;
      else if (metric === "energy") value = c.energy;
      else value = c.symptoms.includes("hot_flashes") ? (c.hot_flashes_count ?? 1) : 0;
    }
    return { date, value };
  });
}

export function average(points: { value: number | null }[]) {
  const vals = points.map((p) => p.value).filter((v): v is number => v != null);
  return vals.length ? { avg: vals.reduce((a, b) => a + b, 0) / vals.length, days: vals.length } : null;
}

export function symptomDays(checkins: FeelCheckin[], from: string, to: string) {
  const counts = Object.fromEntries(CHECKIN_SYMPTOMS.map((s) => [s, 0])) as Record<CheckinSymptom, number>;
  for (const c of checkins) {
    if (c.date < from || c.date > to) continue;
    for (const s of c.symptoms) if (s in counts) counts[s as CheckinSymptom]++;
  }
  return CHECKIN_SYMPTOMS.map((s) => ({ symptom: s, days: counts[s] }))
    .filter((x) => x.days > 0)
    .sort((a, b) => b.days - a.days);
}
