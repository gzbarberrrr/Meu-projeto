import "server-only";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser, hasActiveSubscription } from "@/lib/auth/session";
import { AI_LIMITS, type AiFeature } from "./config";
import { isAiConfigured } from "./client";
import { monthSpendUsd, usesSince } from "./usage";

export type AiBlockReason = "not_configured" | "signed_out" | "disabled" | "no_subscription" | "limit" | "budget";
export type AiAccess = { ok: true; userId: string } | { ok: false; reason: AiBlockReason };

const DAILY: Partial<Record<AiFeature, number>> = {
  assistant: AI_LIMITS.assistantMessagesPerDay,
  meal_photo: AI_LIMITS.mealPhotosPerDay,
};

/** Início do dia (UTC) para os limites diários. */
function startOfDay() {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  return d;
}

/**
 * Pode usar uma funcionalidade com IA? Só com a chave configurada, com o interruptor
 * "Usar funcionalidades de IA" ligado, com subscrição ativa (ou período experimental),
 * dentro do limite diário e do teto mensal. Quando não pode, a app usa a alternativa sem IA.
 */
export async function aiAccess(feature: AiFeature): Promise<AiAccess> {
  if (!isAiConfigured()) return { ok: false, reason: "not_configured" };
  const { user } = await getCurrentUser();
  if (!user) return { ok: false, reason: "signed_out" };
  const supabase = await createClient();
  const { data: profile } = await supabase.from("profiles").select("ai_enabled").eq("id", user.id).maybeSingle();
  if (!profile?.ai_enabled) return { ok: false, reason: "disabled" };
  if (!(await hasActiveSubscription())) return { ok: false, reason: "no_subscription" };
  if ((await monthSpendUsd()) >= AI_LIMITS.monthlyBudgetUsd) return { ok: false, reason: "budget" };
  const limit = DAILY[feature];
  if (limit && (await usesSince(user.id, feature, startOfDay())) >= limit) return { ok: false, reason: "limit" };
  return { ok: true, userId: user.id };
}

/** Para tarefas do servidor (relatório semanal, ligações): sem sessão, mas com a chave e o teto. */
export async function aiAllowedForBackground(): Promise<boolean> {
  return isAiConfigured() && (await monthSpendUsd()) < AI_LIMITS.monthlyBudgetUsd;
}
