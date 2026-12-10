import "server-only";
import { promptFor } from "@/i18n/locales";
import type { Locale } from "@/i18n/routing";
import { createServiceClient } from "@/lib/supabase/server";
import type { QuizAnswers } from "@/lib/quiz/definition";
import type { ConsentMap } from "@/config/consents";
import { AI_FEATURES, AI_LIMITS, AI_MODEL, FALLBACK_BETA } from "./config";
import { getAnthropic, isAiConfigured, logAiError } from "./client";
import { aiAllowedForBackground } from "./access";
import { recordUsage } from "./usage";


const SYSTEM: Record<"pt-PT" | "pt-BR", string> = {
  "pt-PT": `Escreves uma nota curta e pessoal para o resultado do questionário da NutriPhase, uma app de alimentação e movimento para mulheres na perimenopausa, na menopausa e na pós-menopausa. Recebes só as respostas dela (faixa etária, fase, sintomas, objetivo e hábitos); não tens o nome nem dados que a identifiquem.

Escreve em português de Portugal, a tratar por "tu", com calor e sem julgamento, até 90 palavras e em dois parágrafos curtos: o primeiro reconhece o que ela está a viver (sobretudo o sintoma principal) e diz que é comum nesta fase; o segundo explica, em termos simples, como o plano vai ajudar (proteína suficiente, treino de força adaptado, sono, registo dos sintomas). Não prometas resultados, não dês números, não fales de medicação nem de terapêutica hormonal e não faças diagnósticos. Sem culpa, sem comentários sobre o corpo, sem expressões como "queimar gordura", "secar" ou "corpo de verão" e sem palavras em inglês. Responde só com a nota, sem título.`,
  "pt-BR": `Você escreve uma nota curta e pessoal para o resultado do questionário da NutriPhase, um app de alimentação e movimento para mulheres na perimenopausa, na menopausa e na pós-menopausa. Você recebe só as respostas dela (faixa etária, fase, sintomas, objetivo e hábitos); não tem o nome nem dados que a identifiquem.

Escreva em português do Brasil, tratando por "você", com acolhimento e sem julgamento, até 90 palavras e em dois parágrafos curtos: o primeiro reconhece o que ela está vivendo (sobretudo o sintoma principal) e diz que é comum nesta fase; o segundo explica, em termos simples, como o plano vai ajudar (proteína suficiente, treino de força adaptado, sono, registro dos sintomas). Não prometa resultados, não dê números, não fale de medicação nem de terapia hormonal e não faça diagnósticos. Sem culpa, sem comentários sobre o corpo, sem expressões como "queimar gordura", "secar" ou "corpo de verão" e sem palavras em inglês. Responda só com a nota, sem título.`,
};

/** Respostas do quiz sem identificadores: idade em faixa de 5 anos, nunca nome nem email. */
export function quizInput(a: QuizAnswers) {
  const band = a.age ? `${Math.floor(a.age / 5) * 5}-${Math.floor(a.age / 5) * 5 + 4}` : null;
  return {
    faixa_etaria: band,
    fase: a.phase ?? null,
    sintomas: a.symptoms ?? [],
    sintoma_principal: a.mainSymptom ?? null,
    objetivo: a.goal ?? null,
    ths: a.hrt ?? null,
    nivel_de_atividade: a.activity ?? null,
  };
}

interface SessionForText {
  id: string;
  answers: QuizAnswers;
  consents: ConsentMap;
  locale: Locale;
  email_captured_at: string | null;
  result_text?: string | null;
}

/**
 * Nota personalizada do resultado do quiz. Só com o consentimento "funcionalidades de IA";
 * o resultado com texto modelo aparece sempre primeiro, e esta nota é guardada para não repetir a chamada.
 */
export async function quizResultText(session: SessionForText): Promise<string | null> {
  if (session.result_text) return session.result_text;
  if (!session.consents?.ai_features?.granted || !isAiConfigured()) return null;
  // Só nas primeiras 48 horas depois de deixar o email (evita chamadas em sessões antigas).
  if (!session.email_captured_at || Date.now() - Date.parse(session.email_captured_at) > 48 * 3600_000) return null;
  if (!(await aiAllowedForBackground())) return null;
  const db = createServiceClient();
  const since = new Date();
  since.setUTCHours(0, 0, 0, 0);
  const { count } = await db.from("ai_usage").select("id", { count: "exact", head: true }).eq("feature", "quiz_result").gte("created_at", since.toISOString());
  if ((count ?? 0) >= AI_LIMITS.quizResultsPerDay) return null;

  const f = AI_FEATURES.quiz_result;
  try {
    const msg = await getAnthropic().beta.messages.create({
      model: AI_MODEL,
      max_tokens: f.maxTokens,
      betas: [FALLBACK_BETA],
      fallbacks: "default",
      output_config: { effort: f.effort },
      system: [{ type: "text", text: promptFor(SYSTEM, session.locale), cache_control: { type: "ephemeral" } }],
      messages: [{ role: "user", content: [{ type: "text", text: JSON.stringify(quizInput(session.answers)) }] }],
    });
    await recordUsage({ userId: null, feature: "quiz_result", usage: msg.usage, stopReason: msg.stop_reason }).catch(() => null);
    // Verificar o motivo de paragem antes de ler o conteúdo.
    if (msg.stop_reason !== "end_turn") return null;
    const text = msg.content
      .filter((b) => b.type === "text")
      .map((b) => (b as { text: string }).text)
      .join("\n")
      .trim()
      .slice(0, 2000);
    if (!text) return null;
    await db.from("quiz_sessions").update({ result_text: text, result_text_at: new Date().toISOString() }).eq("id", session.id);
    return text;
  } catch (error) {
    logAiError("quiz_result", error);
    return null;
  }
}
