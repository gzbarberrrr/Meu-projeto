import "server-only";
import { createServiceClient } from "@/lib/supabase/server";
import { estimateUsage, type UsageLike } from "@/lib/ai/cost";
import { sendAdminEmail } from "@/server/email/send";
import { AI_LIMITS, AI_MODEL, type AiFeature } from "./config";

/**
 * Regista cada chamada em ai_usage (utilizadora, funcionalidade, modelo, tokens, custo, stop_reason)
 * e verifica o teto mensal. Os tokens de cache lidos ficam registados: é assim que se confirma
 * que o prompt de sistema está mesmo em cache.
 */
export async function recordUsage(input: {
  userId: string | null;
  feature: AiFeature;
  usage: UsageLike;
  model?: string;
  stopReason: string | null;
  batch?: boolean;
}) {
  const model = input.model ?? AI_MODEL;
  const t = estimateUsage(input.usage, model, { batch: input.batch });
  const db = createServiceClient();
  const { error } = await db.from("ai_usage").insert({
    user_id: input.userId,
    feature: input.feature,
    model,
    input_tokens: t.input,
    output_tokens: t.output,
    cache_read_tokens: t.cacheRead,
    cache_write_tokens: t.cacheWrite,
    estimated_cost_usd: Number(t.costUsd.toFixed(6)),
    stop_reason: input.stopReason,
  });
  if (error) console.error("[ia] não foi possível registar o uso");
  if (process.env.NODE_ENV !== "production") {
    console.info(
      `[ia:${input.feature}] ${model} entrada=${t.input} saída=${t.output} cache_lida=${t.cacheRead} cache_escrita=${t.cacheWrite} ~$${t.costUsd.toFixed(4)} (${input.stopReason})`,
    );
  }
  await checkMonthlyBudget().catch(() => null);
}

/** Gasto do mês com IA (todas as utilizadoras). */
export async function monthSpendUsd(): Promise<number> {
  const db = createServiceClient();
  const { data } = await db.rpc("ai_month_spend");
  return Number(data ?? 0);
}

/** Avisa o administrador a 80% e a 100% do teto (uma vez por mês e por nível). */
export async function checkMonthlyBudget() {
  const spend = await monthSpendUsd();
  const budget = AI_LIMITS.monthlyBudgetUsd;
  const month = new Date().toISOString().slice(0, 7);
  const db = createServiceClient();
  for (const level of [100, 80] as const) {
    if (spend < (budget * level) / 100) continue;
    const { error } = await db.from("ai_budget_alerts").insert({ month, level });
    if (error) return; // já avisado neste mês
    await sendAdminEmail(
      level === 100 ? "NutriPhase: teto mensal de IA atingido" : "NutriPhase: 80% do teto mensal de IA",
      level === 100
        ? `O gasto com IA deste mês (${spend.toFixed(2)} USD) atingiu o teto de ${budget} USD. As funcionalidades com IA estão a usar as alternativas sem IA até ao próximo mês ou até o teto ser aumentado (AI_MONTHLY_BUDGET_USD).`
        : `O gasto com IA deste mês já vai em ${spend.toFixed(2)} USD, 80% do teto de ${budget} USD.`,
    );
    return;
  }
}

/** Quantas vezes ela usou uma funcionalidade desde `since`. */
export async function usesSince(userId: string, feature: AiFeature, since: Date): Promise<number> {
  const db = createServiceClient();
  const { count } = await db
    .from("ai_usage")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("feature", feature)
    .gte("created_at", since.toISOString());
  return count ?? 0;
}
