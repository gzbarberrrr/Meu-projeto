import "server-only";
import { promptFor } from "@/i18n/locales";
import type { Locale } from "@/i18n/routing";
import Anthropic from "@anthropic-ai/sdk";
import type {
  BetaContentBlock,
  BetaContentBlockParam,
  BetaMessage,
  BetaMessageParam,
  BetaToolResultBlockParam,
  MessageCreateParamsNonStreaming,
} from "@anthropic-ai/sdk/resources/beta/messages/messages";
import type { SupabaseClient } from "@supabase/supabase-js";
import { mergeUsage, type UsageLike } from "@/lib/ai/cost";
import { minimizeProfile } from "@/lib/ai/minimize";
import type { AssistantEvent } from "@/lib/ai/assistant-events";
import type { AppProfile } from "@/server/app/profile";
import { AI_FEATURES, AI_LIMITS, AI_MODEL, FALLBACK_BETA } from "../config";
import { getAnthropic, aiErrorKind, logAiError } from "../client";
import { recordUsage } from "../usage";
import { assistantSystemPrompt, SUMMARY_INSTRUCTION } from "./prompt";
import { ASSISTANT_TOOLS, runTool, type ToolContext } from "./tools";


/** Parâmetros fixos do pedido: sistema em cache, ferramentas por ordem fixa, esforço explícito. */
export function assistantRequest(locale: Locale, messages: BetaMessageParam[]): MessageCreateParamsNonStreaming {
  const f = AI_FEATURES.assistant;
  return {
    model: AI_MODEL,
    max_tokens: f.maxTokens,
    betas: [FALLBACK_BETA],
    fallbacks: "default",
    output_config: { effort: f.effort },
    // Ponto de cache explícito no fim do prefixo fixo (ferramentas + sistema)…
    system: [{ type: "text", text: assistantSystemPrompt(locale), cache_control: { type: "ephemeral" } }],
    tools: ASSISTANT_TOOLS,
    tool_choice: { type: "auto" },
    // …e cache automática para o resto da conversa, que vai crescendo.
    cache_control: { type: "ephemeral" },
    messages,
  };
}

const WEEKDAY = (locale: Locale, date: string) => new Intl.DateTimeFormat(locale, { weekday: "long", timeZone: "UTC" }).format(new Date(`${date}T12:00:00Z`));

/**
 * Bloco de contexto que vai NA MENSAGEM DELA (nunca no sistema, para não estragar a cache):
 * a data de hoje e o perfil minimizado. Nunca nome, email ou data de nascimento.
 */
export function contextBlock(profile: AppProfile, today: string, locale: Locale, previousSummary?: string | null): string {
  const data = {
    data_de_hoje: today,
    dia_da_semana: WEEKDAY(locale, today),
    variante: locale,
    perfil: minimizeProfile(profile, new Date(`${today}T12:00:00Z`)),
    preferencias: { esconder_calorias: profile.hide_calories },
    ...(previousSummary ? { resumo_da_conversa_anterior: previousSummary } : {}),
  };
  return `<contexto>\n${JSON.stringify(data)}\n</contexto>`;
}

export const isContextText = (text: string) => text.startsWith("<contexto>");

/**
 * Conteúdo a devolver ao Claude no próximo pedido. Sem recurso do servidor, é a resposta tal como veio.
 * Depois de um bloco `fallback` a meio da resposta, os blocos de pensamento e de ferramentas ANTES dele
 * ficam de fora (o modelo que recusou não os pode ver repetidos); o bloco `fallback` fica onde estava.
 */
export function echoContent(content: BetaContentBlock[]): BetaContentBlockParam[] {
  const last = content.map((b) => b.type as string).lastIndexOf("fallback");
  const kept = last < 0 ? content : content.filter((b, i) => i >= last || !["thinking", "redacted_thinking", "tool_use"].includes(b.type as string));
  return kept as unknown as BetaContentBlockParam[];
}

/** Perguntas dela numa conversa (as mensagens só com resultados de ferramentas não contam). */
export function countExchanges(messages: BetaMessageParam[]): number {
  return messages.filter((m) => m.role === "user" && Array.isArray(m.content) && m.content.some((b) => b.type === "text" && !isContextText(b.text))).length;
}

export interface TurnInput {
  userId: string;
  locale: Locale;
  today: string;
  profile: AppProfile;
  question: string;
  conversation: { id: string; messages: BetaMessageParam[] } | null;
  /** Sessão dela (RLS) e cliente do servidor (para gravar as mensagens). */
  db: SupabaseClient;
  serviceDb: SupabaseClient;
  signal?: AbortSignal;
  emit: (e: AssistantEvent) => void;
}

/** Um pedido em streaming: o texto vai sendo enviado ao ecrã; devolve a mensagem final. */
async function streamOnce(locale: Locale, messages: BetaMessageParam[], emit: TurnInput["emit"], signal?: AbortSignal): Promise<BetaMessage> {
  const stream = getAnthropic().beta.messages.stream(assistantRequest(locale, messages), { signal });
  stream.on("text", (delta) => emit({ type: "text", delta }));
  return stream.finalMessage();
}

/** Cria uma conversa nova a partir do resumo da anterior (ao fim de 20 trocas). */
async function summarize(input: TurnInput, history: BetaMessageParam[], usages: UsageLike[]): Promise<string | null> {
  const msg = await getAnthropic()
    .beta.messages.stream(
      assistantRequest(input.locale, [...history, { role: "user", content: [{ type: "text", text: promptFor(SUMMARY_INSTRUCTION, input.locale) }] }]),
      { signal: input.signal },
    )
    .finalMessage();
  usages.push(msg.usage as UsageLike);
  if (msg.stop_reason === "refusal") return null;
  const text = msg.content
    .filter((b) => b.type === "text")
    .map((b) => (b as { text: string }).text)
    .join("\n")
    .trim();
  return text ? text.slice(0, 1500) : null;
}

const CUT_SHORT: Record<Locale, string> = {
  "pt-PT": "Não consegui terminar esta resposta. Podes perguntar de novo, de outra forma?",
  "pt-BR": "Não consegui terminar esta resposta. Pode perguntar de novo, de outra forma?",
  en: "I couldn't finish this answer. Could you ask again, in a different way?",
  fr: "Je n'ai pas pu terminer cette réponse. Pouvez-vous reposer la question autrement ?",
  it: "Non sono riuscita a finire questa risposta. Puoi chiedere di nuovo, in un altro modo?",
  es: "No he podido terminar esta respuesta. ¿Puedes preguntar de nuevo, de otra forma?",
};

export type TurnResult = "ok" | "refusal" | "error";

/**
 * Uma pergunta dela, com o ciclo de ferramentas (no máximo 6 voltas).
 * Só grava no histórico quando a resposta termina bem: o histórico fica sempre válido para ser
 * reenviado tal como está (incluindo pensamento e ferramentas).
 */
export async function runAssistantTurn(input: TurnInput): Promise<TurnResult> {
  const usages: UsageLike[] = [];
  let stopReason: string | null = null;
  try {
    let conversationId = input.conversation?.id ?? null;
    let history = input.conversation?.messages ?? [];
    let summary: string | null = null;

    if (conversationId && countExchanges(history) >= AI_LIMITS.maxExchangesPerConversation) {
      summary = await summarize(input, history, usages);
      conversationId = null;
      history = [];
    }
    if (!conversationId) {
      const { data, error } = await input.serviceDb
        .from("ai_conversations")
        .insert({ user_id: input.userId, title: input.question.slice(0, 80), summary })
        .select("id")
        .single();
      if (error || !data) throw new Error("conversation");
      conversationId = data.id as string;
      input.emit({ type: "conversation", id: conversationId });
    }

    const userMessage: BetaMessageParam = {
      role: "user",
      content: [
        { type: "text", text: contextBlock(input.profile, input.today, input.locale, summary) },
        { type: "text", text: input.question },
      ],
    };
    const fresh: BetaMessageParam[] = [userMessage];
    const ctx: ToolContext = { userId: input.userId, locale: input.locale, today: input.today, profile: input.profile, db: input.db, serviceDb: input.serviceDb };

    for (let i = 0; i < AI_LIMITS.maxToolIterations; i++) {
      if (i > 0) input.emit({ type: "text", delta: "\n\n" });
      const msg = await streamOnce(input.locale, [...history, ...fresh], input.emit, input.signal);
      usages.push(msg.usage as UsageLike);
      stopReason = msg.stop_reason;

      // Verificar o motivo de paragem ANTES de usar o conteúdo.
      if (msg.stop_reason === "refusal") {
        console.warn(`[ia:assistant] recusa (${msg.stop_details?.category ?? "sem categoria"})`);
        input.emit({ type: "refusal" });
        return "refusal";
      }
      let content = echoContent(msg.content);
      if (msg.stop_reason !== "tool_use") {
        // end_turn, max_tokens ou stop_sequence: termina aqui. Um pedido de ferramenta cortado
        // (max_tokens) não é executado nem guardado, para o histórico continuar válido.
        if (content.some((b) => b.type === "tool_use")) content = content.filter((b) => b.type === "text");
        if (!content.some((b) => b.type === "text" && b.text.trim())) {
          const text = CUT_SHORT[input.locale];
          input.emit({ type: "text", delta: text });
          content = [...content, { type: "text", text }];
        }
        fresh.push({ role: "assistant", content });
        break;
      }
      fresh.push({ role: "assistant", content });

      const results: BetaToolResultBlockParam[] = [];
      for (const block of content) {
        if (block.type !== "tool_use") continue;
        const out = await runTool(block.name, block.input, ctx);
        if (out.proposal) input.emit({ type: "proposal", proposal: out.proposal });
        results.push({ type: "tool_result", tool_use_id: block.id, content: out.content, ...(out.isError ? { is_error: true } : {}) });
      }
      fresh.push({ role: "user", content: results });
      if (i === AI_LIMITS.maxToolIterations - 1) {
        // Demasiadas voltas: fecha a troca com uma resposta curta, para o histórico continuar válido.
        input.emit({ type: "text", delta: CUT_SHORT[input.locale] });
        fresh.push({ role: "assistant", content: [{ type: "text", text: CUT_SHORT[input.locale] }] });
      }
    }

    const { data: rows, error } = await input.serviceDb
      .from("ai_messages")
      .insert(fresh.map((m) => ({ conversation_id: conversationId, role: m.role, content: m.content })))
      .select("id, role");
    if (error) throw new Error("save");
    await input.serviceDb.from("ai_conversations").update({ updated_at: new Date().toISOString() }).eq("id", conversationId);
    const lastAssistant = [...(rows ?? [])].reverse().find((r) => r.role === "assistant");
    input.emit({
      type: "done",
      messageId: (lastAssistant?.id as number | undefined) ?? null,
      limitReachedSoon: countExchanges([...history, ...fresh]) >= AI_LIMITS.maxExchangesPerConversation,
    });
    return "ok";
  } catch (error) {
    if (error instanceof Anthropic.APIUserAbortError) return "error";
    logAiError("assistant", error);
    stopReason = stopReason ?? "error";
    input.emit({ type: "error", kind: error instanceof Anthropic.APIError ? aiErrorKind(error) : "unknown" });
    return "error";
  } finally {
    if (usages.length) await recordUsage({ userId: input.userId, feature: "assistant", usage: mergeUsage(usages, AI_MODEL), stopReason }).catch(() => null);
  }
}
