/** Painel interno: contas simples a partir de dados agregados (sem nomes nem emails). */
import type { QuizAnswers } from "@/lib/quiz/definition";

export interface FunnelCounts {
  started: number;
  completed: number;
  email: number;
  checkout: number;
  trial: number;
  paid: number;
}

export interface FunnelStep {
  key: keyof FunnelCounts;
  count: number;
  /** Percentagem em relação ao início (0 a 100). */
  ofStart: number;
  /** Percentagem em relação ao passo anterior. */
  ofPrevious: number;
}

const pct = (n: number, d: number) => (d > 0 ? Math.round((n / d) * 1000) / 10 : 0);

export function funnelSteps(c: FunnelCounts): FunnelStep[] {
  const keys: (keyof FunnelCounts)[] = ["started", "completed", "email", "checkout", "trial", "paid"];
  return keys.map((key, i) => ({ key, count: c[key], ofStart: pct(c[key], c.started), ofPrevious: i === 0 ? 100 : pct(c[key], c[keys[i - 1]]) }));
}

export interface TrialRow {
  status: string;
  in_trial: boolean;
}

/** Períodos grátis já terminados: quantos passaram a pagar. */
export function trialConversion(rows: TrialRow[]) {
  const ended = rows.filter((r) => !r.in_trial);
  const paid = ended.filter((r) => r.status === "active" || r.status === "past_due").length;
  return { ended: ended.length, paid, rate: pct(paid, ended.length) };
}

export interface Tally {
  key: string;
  count: number;
  pct: number;
}

function tally(values: (string | undefined | null)[], base: number): Tally[] {
  const counts = new Map<string, number>();
  for (const v of values) if (v) counts.set(v, (counts.get(v) ?? 0) + 1);
  return [...counts]
    .map(([key, count]) => ({ key, count, pct: pct(count, base) }))
    .sort((a, b) => b.count - a.count || a.key.localeCompare(b.key));
}

export function ageBandOf(age: number | undefined): string | undefined {
  if (!age) return undefined;
  if (age < 40) return "18-39";
  if (age < 45) return "40-44";
  if (age < 50) return "45-49";
  if (age < 55) return "50-54";
  if (age < 60) return "55-59";
  return "60+";
}

/** Respostas mais comuns do quiz (percentagem de quem respondeu ao questionário). */
export function answerStats(answers: QuizAnswers[]) {
  const n = answers.length;
  return {
    total: n,
    symptoms: tally(answers.flatMap((a) => a.symptoms ?? []), n),
    mainSymptom: tally(answers.map((a) => a.mainSymptom), n),
    phase: tally(answers.map((a) => a.phase), n),
    goal: tally(answers.map((a) => a.goal), n),
    hrt: tally(answers.map((a) => a.hrt), n),
    age: tally(answers.map((a) => ageBandOf(a.age)), n),
    activity: tally(answers.map((a) => a.activity), n),
    restrictions: tally(answers.flatMap((a) => a.restrictions ?? []), n),
    cooking: tally(answers.map((a) => a.cookingTime), n),
  };
}

export interface RetentionRow {
  cohort: string;
  size: number;
  week: number;
  active: number;
}

export interface CohortLine {
  cohort: string;
  size: number;
  /** Percentagem ativa (com pelo menos um registo) em cada semana; null = semana ainda não chegou. */
  weeks: (number | null)[];
}

export function retentionMatrix(rows: RetentionRow[], weeks = 8): CohortLine[] {
  const byCohort = new Map<string, CohortLine>();
  for (const r of rows) {
    const line = byCohort.get(r.cohort) ?? { cohort: r.cohort, size: r.size, weeks: Array<number | null>(weeks).fill(null) };
    if (r.week >= 0 && r.week < weeks) line.weeks[r.week] = pct(r.active, r.size);
    byCohort.set(r.cohort, line);
  }
  return [...byCohort.values()].sort((a, b) => b.cohort.localeCompare(a.cohort));
}

/** Origem das visitas (utm_source): sessões e quantas chegaram ao período grátis. */
export function sourceStats(rows: { utm_source: string | null; converted: boolean }[]) {
  const m = new Map<string, { sessions: number; converted: number }>();
  for (const r of rows) {
    const key = r.utm_source || "";
    const s = m.get(key) ?? { sessions: 0, converted: 0 };
    s.sessions++;
    if (r.converted) s.converted++;
    m.set(key, s);
  }
  return [...m]
    .map(([source, s]) => ({ source, ...s, rate: pct(s.converted, s.sessions) }))
    .sort((a, b) => b.sessions - a.sessions);
}
