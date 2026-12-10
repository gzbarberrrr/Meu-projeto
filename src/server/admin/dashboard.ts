import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { AI_LIMITS } from "@/server/ai/config";
import { monthSpendUsd } from "@/server/ai/usage";
import { answerStats, funnelSteps, retentionMatrix, sourceStats, trialConversion, type RetentionRow } from "@/lib/admin/stats";
import type { QuizAnswers } from "@/lib/quiz/definition";

export const PERIODS = [7, 30, 90, 365] as const;
export type Period = (typeof PERIODS)[number];

const chunks = <T,>(list: T[], size: number) => Array.from({ length: Math.ceil(list.length / size) }, (_, i) => list.slice(i * size, (i + 1) * size));

/**
 * Números do painel. Só agregados: o painel nunca mostra nomes, emails ou respostas de uma pessoa.
 * Chamar só depois de confirmar que quem pede é da administração.
 */
export async function loadDashboard(db: SupabaseClient, days: Period, now = new Date()) {
  const since = new Date(now.getTime() - days * 86_400_000).toISOString();
  const count = async (build: (q: ReturnType<typeof base>) => ReturnType<typeof base>) => (await build(base())).count ?? 0;
  const base = () => db.from("quiz_sessions").select("id", { count: "exact", head: true }).gte("created_at", since);

  const [started, completed, email, checkout, trial, convertedRows, trials, retention, answers, sources, aiSpend] = await Promise.all([
    count((q) => q),
    count((q) => q.not("completed_at", "is", null)),
    count((q) => q.not("email_captured_at", "is", null)),
    count((q) => q.not("checkout_session_id", "is", null)),
    count((q) => q.eq("converted", true)),
    db.from("quiz_sessions").select("user_id").gte("created_at", since).eq("converted", true).not("user_id", "is", null).limit(20000),
    db.from("subscriptions").select("status, in_trial").gte("trial_end", since).lte("trial_end", now.toISOString()).limit(50000),
    db.rpc("admin_retention", { p_weeks: 8 }),
    db.from("quiz_sessions").select("answers").gte("created_at", since).not("completed_at", "is", null).limit(20000),
    db.from("quiz_sessions").select("utm_source, converted").gte("created_at", since).limit(50000),
    monthSpendUsd().catch(() => null),
  ]);

  // Pagas: das que chegaram ao período grátis, quantas já pagam.
  const userIds = [...new Set(((convertedRows.data ?? []) as { user_id: string }[]).map((r) => r.user_id))];
  let paid = 0;
  for (const ids of chunks(userIds, 300)) {
    const { count: n } = await db.from("subscriptions").select("user_id", { count: "exact", head: true }).in("user_id", ids).in("status", ["active", "past_due"]).eq("in_trial", false);
    paid += n ?? 0;
  }

  return {
    days,
    funnel: funnelSteps({ started, completed, email, checkout, trial, paid }),
    trial: trialConversion((trials.data ?? []) as { status: string; in_trial: boolean }[]),
    retention: retentionMatrix(((retention.data ?? []) as RetentionRow[]).map((r) => ({ ...r, cohort: String(r.cohort) }))),
    answers: answerStats(((answers.data ?? []) as { answers: QuizAnswers }[]).map((r) => r.answers ?? {})),
    sources: sourceStats((sources.data ?? []) as { utm_source: string | null; converted: boolean }[]),
    ai: { spendUsd: aiSpend, budgetUsd: AI_LIMITS.monthlyBudgetUsd },
  };
}

export type Dashboard = Awaited<ReturnType<typeof loadDashboard>>;
