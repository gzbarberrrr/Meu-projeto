import "server-only";

/**
 * Configuração do Claude (secção 5.1.1). Mudar de modelo é mudar UMA linha: AI_MODEL.
 * Pensamento adaptativo (sempre ligado neste modelo); a profundidade controla-se com `effort`.
 * Nunca enviar temperature, top_p, top_k, budget_tokens nem mensagens de "prefill".
 */
export const AI_MODEL = "claude-opus-5-5";

export type AiFeature = "assistant" | "meal_photo" | "weekly_report" | "quiz_result" | "insight_text" | "admin_draft";
type Effort = "low" | "medium" | "high";

/** Esforço e limite de tokens (o pensamento conta para o max_tokens) de cada funcionalidade. */
export const AI_FEATURES: Record<Exclude<AiFeature, "admin_draft">, { effort: Effort; maxTokens: number }> = {
  assistant: { effort: "low", maxTokens: 8000 },
  meal_photo: { effort: "medium", maxTokens: 12000 },
  weekly_report: { effort: "medium", maxTokens: 8000 },
  quiz_result: { effort: "low", maxTokens: 4000 },
  insight_text: { effort: "low", maxTokens: 3000 },
};

/** Recusas por política: o servidor da Anthropic repete o pedido no modelo de recurso recomendado. */
export const FALLBACK_BETA = "server-side-fallback-2026-07-01";

const num = (v: string | undefined, fallback: number) => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : fallback;
};

/** Limites (configuráveis por variáveis de ambiente). */
export const AI_LIMITS = {
  assistantMessagesPerDay: num(process.env.AI_ASSISTANT_DAILY_LIMIT, 30),
  mealPhotosPerDay: num(process.env.AI_PHOTO_DAILY_LIMIT, 10),
  /** Teto global de gasto por mês, em dólares. Aviso ao administrador a 80% e a 100%; a 100% a IA desliga-se. */
  monthlyBudgetUsd: num(process.env.AI_MONTHLY_BUDGET_USD, 300),
  /** Textos do resultado do quiz por dia (todas as pessoas): o quiz é anónimo, por isso há um teto global. */
  quizResultsPerDay: num(process.env.AI_QUIZ_DAILY_LIMIT, 500),
  /** Trocas por conversa; depois começa uma conversa nova a partir de um resumo. */
  maxExchangesPerConversation: 20,
  /** Iterações de ferramentas num só pedido do assistente. */
  maxToolIterations: 6,
};

export { AI_PRICING } from "@/lib/ai/cost";
