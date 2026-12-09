"use server";

import { z } from "zod";
import { getLocale } from "next-intl/server";
import { cookies } from "next/headers";
import { CONSENT_VERSIONS, type ConsentMap } from "@/config/consents";
import { isQuizComplete, quizAnswersSchema } from "@/lib/quiz/definition";
import { parseUtm, UTM_COOKIE } from "@/lib/analytics/events";
import { createServiceClient } from "@/lib/supabase/server";
import { canUseServerStorage, isUuid } from "@/server/quiz/sessions";
import { sendFunnelEmail } from "@/server/email/send";

const progressSchema = z.object({
  id: z.string().refine(isUuid),
  step: z.number().int().min(0).max(20),
  answers: quizAnswersSchema,
  analytics: z.boolean(),
});

/**
 * Guarda o progresso de forma anónima (sem email). Não grava nada sem idade ≥ 18:
 * o schema das respostas recusa idades abaixo disso.
 */
export async function saveQuizProgress(input: z.input<typeof progressSchema>): Promise<{ saved: boolean }> {
  const parsed = progressSchema.safeParse(input);
  if (!parsed.success || !canUseServerStorage()) return { saved: false };
  const { id, step, answers, analytics } = parsed.data;
  const db = createServiceClient();

  const { data: existing } = await db.from("quiz_sessions").select("email_captured_at").eq("id", id).maybeSingle();
  if (existing?.email_captured_at) return { saved: false }; // concluído: não reescrever

  const utm = parseUtm((await cookies()).get(UTM_COOKIE)?.value);
  const now = new Date().toISOString();
  const { error } = await db.from("quiz_sessions").upsert({
    id,
    answers,
    current_step: step,
    locale: await getLocale(),
    consents: { analytics: { granted: analytics, version: CONSENT_VERSIONS.analytics, at: now } },
    ...(existing ? {} : utm),
  });
  return { saved: !error };
}

const emailSchema = z.object({
  id: z.string().refine(isUuid),
  answers: quizAnswersSchema,
  name: z.string().trim().min(1, "name").max(60, "name"),
  email: z.string().trim().toLowerCase().email("email"),
  terms: z.boolean().refine((v) => v, "terms"),
  health: z.boolean().refine((v) => v, "health"),
  ai: z.boolean(),
  marketing: z.boolean(),
  analytics: z.boolean(),
});

export type EmailStepError = "name" | "email" | "terms" | "health" | "incomplete" | "generic";

export async function submitQuizEmail(input: z.input<typeof emailSchema>): Promise<{ ok: true } | { error: EmailStepError }> {
  const parsed = emailSchema.safeParse(input);
  if (!parsed.success) return { error: (parsed.error.issues[0]?.message as EmailStepError) ?? "generic" };
  const { id, answers, name, email, ai, marketing, analytics } = parsed.data;
  if (!isQuizComplete(answers) || answers.age === undefined) return { error: "incomplete" };
  // Sem base de dados configurada, o resultado é mostrado a partir das respostas locais.
  if (!canUseServerStorage()) return { ok: true };

  const now = new Date().toISOString();
  const record = (granted: boolean, kind: keyof typeof CONSENT_VERSIONS) => ({ granted, version: CONSENT_VERSIONS[kind], at: now });
  const consents: ConsentMap = {
    terms: record(true, "terms"),
    health_data: record(true, "health_data"),
    ai_features: record(ai, "ai_features"),
    marketing: record(marketing, "marketing"),
    analytics: record(analytics, "analytics"),
  };

  const db = createServiceClient();
  const utm = parseUtm((await cookies()).get(UTM_COOKIE)?.value);
  const { data: existing } = await db.from("quiz_sessions").select("id, email_captured_at").eq("id", id).maybeSingle();
  const { error } = await db.from("quiz_sessions").upsert({
    id,
    answers,
    name,
    email,
    consents,
    locale: await getLocale(),
    completed_at: now,
    email_captured_at: existing?.email_captured_at ?? now,
    ...(existing ? {} : utm),
  });
  if (error) return { error: "generic" };

  // Email do dia 0 ("o teu plano"): pedido pela própria, por isso sai mesmo sem consentimento de marketing.
  if (!existing?.email_captured_at) await sendFunnelEmail(id, "plan_ready").catch(() => undefined);
  return { ok: true };
}
