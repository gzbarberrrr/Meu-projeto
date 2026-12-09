import "server-only";
import { createServiceClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import { quizAnswersSchema, type QuizAnswers } from "@/lib/quiz/definition";
import type { ConsentMap } from "@/config/consents";
import type { Locale } from "@/i18n/routing";

export interface QuizSession {
  id: string;
  answers: QuizAnswers;
  name: string | null;
  email: string | null;
  consents: ConsentMap;
  locale: Locale;
  converted: boolean;
  user_id: string | null;
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  email_captured_at: string | null;
  checkout_session_id: string | null;
  auto_login_used_at: string | null;
  unsubscribed_at: string | null;
  result_text: string | null;
  created_at: string;
}

export const canUseServerStorage = () => isSupabaseConfigured() && Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY);

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isUuid = (v: unknown): v is string => typeof v === "string" && UUID.test(v);

/** Lê uma sessão do quiz pelo id (só no servidor). As respostas são validadas outra vez. */
export async function getQuizSession(id: string): Promise<QuizSession | null> {
  if (!canUseServerStorage() || !isUuid(id)) return null;
  const { data } = await createServiceClient().from("quiz_sessions").select("*").eq("id", id).maybeSingle();
  if (!data) return null;
  const answers = quizAnswersSchema.safeParse(data.answers);
  return { ...(data as QuizSession), answers: answers.success ? answers.data : {} };
}
