import "server-only";
import { getTranslations } from "next-intl/server";
import type { AssistantBlock } from "@/lib/ai/assistant-events";
import type { AppProfile } from "@/server/app/profile";
import { aiAccess } from "../access";

/** Quatro sugestões a partir dos sintomas dela (o principal primeiro), completadas com perguntas gerais. */
export async function assistantSuggestions(profile: AppProfile): Promise<string[]> {
  const t = await getTranslations("Assistant.suggestion");
  const symptoms = [profile.main_symptom, ...(profile.symptoms ?? [])].filter((s): s is string => Boolean(s));
  const fromSymptoms = [...new Set(symptoms)].filter((s) => t.has(s)).slice(0, 2).map((s) => t(s as never));
  const general = [0, 1, 2, 3].map((i) => t(`general.${i}` as never));
  return [...fromSymptoms, ...general].slice(0, 4);
}

/** Motivo para mostrar logo a alternativa sem IA (null quando o assistente pode responder). */
export async function assistantBlock(): Promise<AssistantBlock | null> {
  const access = await aiAccess("assistant");
  return access.ok ? null : access.reason;
}
