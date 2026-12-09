/**
 * Eventos que o servidor envia ao ecrã do assistente (uma linha JSON por evento).
 * Partilhado entre o servidor e o navegador: só tipos, nada de segredos.
 */

export type Proposal =
  | {
      kind: "meal";
      mealPlanId: number;
      recipeId: string;
      recipeSlug: string;
      fromTitle: string;
      toTitle: string;
      mealType: string;
      day: string;
      kcal: number | null;
      proteinG: number;
      reason: string;
    }
  | {
      kind: "workout";
      workoutPlanId: number;
      workoutId: string;
      workoutSlug: string;
      fromTitle: string;
      toTitle: string;
      day: string;
      minutes: number;
      reason: string;
    }
  | { kind: "symptom"; symptom: string; day: string; reason: string };

export type AssistantEvent =
  | { type: "conversation"; id: string }
  | { type: "text"; delta: string }
  | { type: "proposal"; proposal: Proposal }
  | { type: "red_flag"; flags: string[] }
  | { type: "done"; messageId: number | null; limitReachedSoon: boolean }
  | { type: "refusal" }
  | { type: "error"; kind: string };

/** Motivos por que o assistente não responde (e a app mostra a alternativa sem IA). */
export type AssistantBlock = "not_configured" | "signed_out" | "disabled" | "no_subscription" | "limit" | "budget" | "invalid";
