import "server-only";
import type { BetaContentBlockParam } from "@anthropic-ai/sdk/resources/beta/messages/messages";
import { createClient } from "@/lib/supabase/server";
import type { Proposal } from "@/lib/ai/assistant-events";
import { isContextText } from "./run";
import { proposalFromToolResult } from "./tools";

export interface ConversationSummary {
  id: string;
  title: string | null;
  updatedAt: string;
}

/** Conversas dela (a RLS garante que só vê as suas). */
export async function listConversations(limit = 30): Promise<ConversationSummary[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("ai_conversations").select("id, title, updated_at").order("updated_at", { ascending: false }).limit(limit);
  return (data ?? []).map((c) => ({ id: c.id, title: c.title, updatedAt: c.updated_at }));
}

export interface ChatBubble {
  role: "user" | "assistant";
  text: string;
  proposals: Proposal[];
  /** Id da última mensagem do assistente neste balão (para o 👍/👎). */
  messageId: number | null;
  feedback: 1 | -1 | null;
}

/**
 * Converte o histórico guardado (com contexto, pensamento e ferramentas) em balões para o ecrã:
 * cada pergunta dela num balão; as voltas do assistente com ferramentas juntas num só balão.
 */
export function toBubbles(rows: { id: number; role: "user" | "assistant"; content: unknown; feedback: number | null }[]): ChatBubble[] {
  const out: ChatBubble[] = [];
  for (const row of rows) {
    const blocks = (Array.isArray(row.content) ? row.content : [{ type: "text", text: String(row.content) }]) as BetaContentBlockParam[];
    if (row.role === "user") {
      const text = blocks
        .filter((b) => b.type === "text" && !isContextText(b.text))
        .map((b) => (b as { text: string }).text)
        .join("\n");
      const proposals = blocks
        .filter((b) => b.type === "tool_result")
        .map((b) => proposalFromToolResult((b as { content?: unknown }).content))
        .filter((p): p is Proposal => p !== null);
      if (proposals.length && out.at(-1)?.role === "assistant") out.at(-1)!.proposals.push(...proposals);
      if (text) out.push({ role: "user", text, proposals: [], messageId: null, feedback: null });
      continue;
    }
    const text = blocks
      .filter((b) => b.type === "text")
      .map((b) => (b as { text: string }).text)
      .join("")
      .trim();
    const last = out.at(-1);
    if (last?.role === "assistant") {
      if (text) last.text = last.text ? `${last.text}\n\n${text}` : text;
      last.messageId = row.id;
      last.feedback = (row.feedback as 1 | -1 | null) ?? null;
    } else {
      out.push({ role: "assistant", text, proposals: [], messageId: row.id, feedback: (row.feedback as 1 | -1 | null) ?? null });
    }
  }
  return out;
}

export async function getConversation(id: string): Promise<{ id: string; title: string | null; bubbles: ChatBubble[] } | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const supabase = await createClient();
  const { data: conv } = await supabase.from("ai_conversations").select("id, title").eq("id", id).maybeSingle();
  if (!conv) return null;
  const { data: rows } = await supabase.from("ai_messages").select("id, role, content, feedback").eq("conversation_id", id).order("id");
  return { id: conv.id, title: conv.title, bubbles: toBubbles((rows ?? []) as never) };
}
