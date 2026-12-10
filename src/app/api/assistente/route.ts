import { NextResponse } from "next/server";
import { z } from "zod";
import type { BetaMessageParam } from "@anthropic-ai/sdk/resources/beta/messages/messages";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import { detectRedFlags } from "@/lib/health/red-flags";
import type { AssistantEvent } from "@/lib/ai/assistant-events";
import { aiAccess } from "@/server/ai/access";
import { runAssistantTurn } from "@/server/ai/assistant/run";
import { getAppProfile, profileToday } from "@/server/app/profile";
import { asLocale } from "@/i18n/locales";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

const bodySchema = z.object({
  conversationId: z.string().uuid().nullable().optional(),
  message: z.string().trim().min(1).max(2000),
});

/**
 * "Pergunta à NutriPhase": responde em streaming, uma linha JSON por evento.
 * Sem chave, sem subscrição, com o interruptor desligado ou acima dos limites, devolve o motivo
 * e o ecrã mostra a alternativa sem IA.
 */
export async function POST(request: Request) {
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "invalid" }, { status: 400 });

  const access = await aiAccess("assistant");
  if (!access.ok) {
    const status = access.reason === "signed_out" ? 401 : access.reason === "limit" || access.reason === "budget" ? 429 : 403;
    return NextResponse.json({ error: access.reason }, { status });
  }
  const profile = await getAppProfile();
  if (!profile) return NextResponse.json({ error: "signed_out" }, { status: 401 });

  const db = await createClient();
  let conversation: { id: string; messages: BetaMessageParam[] } | null = null;
  if (parsed.data.conversationId) {
    // Lida com a sessão dela: a RLS garante que a conversa é dela.
    const { data: conv } = await db.from("ai_conversations").select("id").eq("id", parsed.data.conversationId).maybeSingle();
    if (!conv) return NextResponse.json({ error: "invalid" }, { status: 404 });
    const { data: rows } = await db.from("ai_messages").select("role, content").eq("conversation_id", conv.id).order("id");
    conversation = { id: conv.id, messages: (rows ?? []).map((r) => ({ role: r.role, content: r.content })) as BetaMessageParam[] };
  }

  const today = profileToday(profile);
  const locale = asLocale(profile.locale);
  // Sinais de alarme detetados na pergunta: o cartão fixo aparece sempre, com ou sem IA.
  const flags = detectRedFlags({ phase: profile.phase, note: parsed.data.message });

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const emit = (e: AssistantEvent) => {
        try {
          controller.enqueue(encoder.encode(`${JSON.stringify(e)}\n`));
        } catch {
          // o ecrã fechou a ligação
        }
      };
      if (flags.length) emit({ type: "red_flag", flags });
      await runAssistantTurn({
        userId: access.userId,
        locale,
        today,
        profile,
        question: parsed.data.message,
        conversation,
        db,
        serviceDb: createServiceClient(),
        signal: request.signal,
        emit,
      });
      try {
        controller.close();
      } catch {
        // já fechado
      }
    },
  });
  return new Response(stream, {
    headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store", "X-Accel-Buffering": "no" },
  });
}
