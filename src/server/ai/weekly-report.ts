import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { MessageCreateParamsNonStreaming } from "@anthropic-ai/sdk/resources/messages/messages";
import { z } from "zod";
import ptPT from "../../../messages/pt-PT.json";
import ptBR from "../../../messages/pt-BR.json";
import { addDays, hourIn, todayIn, weekday, weekStart } from "@/lib/dates";
import { ageBand } from "@/lib/ai/minimize";
import { findCorrelations, type Correlation } from "@/lib/insights/correlations";
import { reportInput, templateReport, weeklyStats, type WeeklyStats } from "@/lib/insights/weekly";
import { loadInsightDays } from "@/server/insights/data";
import { AI_FEATURES, AI_MODEL } from "./config";
import { getAnthropic, logAiError } from "./client";
import { aiAllowedForBackground } from "./access";
import { recordUsage } from "./usage";

type Locale = "pt-PT" | "pt-BR";

const SYSTEM: Record<Locale, string> = {
  "pt-PT": `Escreves o relatório semanal da NutriPhase, uma app para mulheres na perimenopausa, na menopausa e na pós-menopausa. Recebes só números da semana dela, já calculados pela app; não tens o nome nem outros dados que a identifiquem.

Escreve em português de Portugal, a tratar por "tu", com calor e sem julgamento: um título curto, um texto até 120 palavras e uma sugestão prática para a próxima semana (uma frase).
- Usa apenas os números que recebes. Não inventes valores, causas nem diagnósticos. Se houver poucos registos, di-lo com simpatia.
- Celebra o que correu bem (registos, treinos, sono melhor) antes do que pode melhorar.
- As "ligacoes_nos_registos" são padrões nos registos dela, não provas: apresenta-as como "parece que" e nunca como certeza.
- Sem culpa, sem vergonha, sem comentários sobre o corpo e sem expressões como "queimar gordura", "secar" ou "corpo de verão". Nenhuma palavra em inglês.
- Não dês conselhos médicos nem sobre medicação ou terapêutica hormonal.
- Nomes de sintomas: hot_flashes = afrontamentos, night_sweats = suores noturnos, brain_fog = névoa mental, anxiety = ansiedade, irritability = irritabilidade, aches = dores, bloating = inchaço, headache = dor de cabeça.`,
  "pt-BR": `Você escreve o relatório semanal da NutriPhase, um app para mulheres na perimenopausa, na menopausa e na pós-menopausa. Você recebe só números da semana dela, já calculados pelo app; não tem o nome nem outros dados que a identifiquem.

Escreva em português do Brasil, tratando por "você", com acolhimento e sem julgamento: um título curto, um texto de até 120 palavras e uma sugestão prática para a próxima semana (uma frase).
- Use apenas os números que recebe. Não invente valores, causas nem diagnósticos. Se houver poucos registros, diga isso com simpatia.
- Celebre o que foi bem (registros, treinos, sono melhor) antes do que pode melhorar.
- As "ligacoes_nos_registos" são padrões nos registros dela, não provas: apresente-as como "parece que" e nunca como certeza.
- Sem culpa, sem vergonha, sem comentários sobre o corpo e sem expressões como "queimar gordura", "secar" ou "corpo de verão". Nenhuma palavra em inglês.
- Não dê conselhos médicos nem sobre medicação ou terapia hormonal.
- Nomes de sintomas: hot_flashes = fogachos, night_sweats = suores noturnos, brain_fog = névoa mental, anxiety = ansiedade, irritability = irritabilidade, aches = dores, bloating = inchaço, headache = dor de cabeça.`,
};

/** Formato da resposta (saída estruturada) e a validação que corre antes de mostrar. */
const REPORT_JSON_SCHEMA = {
  type: "object",
  properties: { titulo: { type: "string" }, texto: { type: "string" }, sugestao: { type: "string" } },
  required: ["titulo", "texto", "sugestao"],
  additionalProperties: false,
} as const;
export const reportSchema = z.object({
  titulo: z.string().trim().min(1).max(120),
  texto: z.string().trim().min(1).max(1500),
  sugestao: z.string().trim().min(1).max(400),
});

export function reportRequest(locale: Locale, input: unknown): MessageCreateParamsNonStreaming {
  const f = AI_FEATURES.weekly_report;
  return {
    model: AI_MODEL,
    max_tokens: f.maxTokens,
    output_config: { effort: f.effort, format: { type: "json_schema", schema: REPORT_JSON_SCHEMA as never } },
    system: [{ type: "text", text: SYSTEM[locale], cache_control: { type: "ephemeral" } }],
    messages: [{ role: "user", content: [{ type: "text", text: JSON.stringify(input) }] }],
  };
}

const MESSAGES = { "pt-PT": ptPT, "pt-BR": ptBR } as const;
const symptomName = (locale: Locale) => (s: string) =>
  ((MESSAGES[locale].Checkin.symptom as Record<string, string>)[s] ?? (MESSAGES[locale].Feel as unknown as { symptom?: Record<string, string> }).symptom?.[s] ?? s);

/** custom_id do lote: só letras, números, "_" e "-". */
const customId = (userId: string, week: string) => `${userId}_${week}`;
const parseCustomId = (id: string) => ({ userId: id.slice(0, 36), week: id.slice(37) });

interface DueProfile {
  id: string;
  timezone: string | null;
  locale: string | null;
  birth_date: string | null;
  phase: string | null;
  goal: string | null;
  ai_enabled: boolean;
}

/** Calcula e grava o relatório (texto modelo) e as ligações de uma pessoa. Devolve os dados para a IA. */
export async function prepareWeeklyReport(db: SupabaseClient, p: DueProfile, today: string) {
  const locale: Locale = p.locale === "pt-BR" ? "pt-BR" : "pt-PT";
  // O relatório de domingo é sobre a semana que está a acabar (segunda a domingo).
  const week = weekStart(today);
  const [days, workoutsRes, mealsRes] = await Promise.all([
    loadInsightDays(db, p.id, addDays(week, -21), addDays(week, 6)),
    db.from("workout_plans").select("done, workout:workouts (category)").eq("user_id", p.id).eq("week_start", week),
    db.from("meal_plans").select("done").eq("user_id", p.id).eq("week_start", week),
  ]);
  const stats: WeeklyStats = weeklyStats({
    weekStart: week,
    week: days.filter((d) => d.date >= week),
    previousWeek: days.filter((d) => d.date >= addDays(week, -7) && d.date < week),
    workouts: ((workoutsRes.data ?? []) as unknown as { done: boolean; workout: { category: string } | null }[]).map((w) => ({ done: w.done, category: w.workout?.category ?? null })),
    meals: (mealsRes.data ?? []) as { done: boolean }[],
  });
  const correlations: Correlation[] = findCorrelations(days);
  const template = templateReport(stats, locale, symptomName(locale));

  const { error } = await db.from("insights").insert({
    user_id: p.id,
    week_start: week,
    kind: "weekly_report",
    text: template.text,
    data: { title: template.title, suggestion: template.suggestion, stats, source: "template" },
  });
  if (error) return null; // já existe (índice único): não repetir
  if (correlations.length) {
    // Primeira vez nesta semana (o relatório acabou de ser criado), por isso não há repetidos.
    await db.from("insights").insert(correlations.map((c) => ({ user_id: p.id, week_start: week, kind: "correlation", text: c.key, data: { ...c } })));
  }
  return {
    locale,
    week,
    stats,
    input: reportInput(stats, correlations, { faixa_etaria: ageBand(p.birth_date, new Date(`${today}T12:00:00Z`)), fase: p.phase, objetivo: p.goal }),
  };
}

/**
 * Tarefa de hora a hora:
 * 1) recolhe os lotes que já terminaram e troca o texto modelo pelo texto do Claude;
 * 2) ao domingo, a partir das 19h no fuso de cada pessoa, prepara o relatório e envia um lote
 *    (metade do preço) para quem tem subscrição ativa e as funcionalidades de IA ligadas.
 */
export async function runWeeklyReports(db: SupabaseClient, now = new Date()) {
  const result = { collected: 0, prepared: 0, queued: 0, errors: 0 };
  result.collected = await collectBatches(db).catch((e) => {
    logAiError("weekly_report", e);
    return 0;
  });

  const [{ data: profiles }, { data: subs }] = await Promise.all([
    db.from("profiles").select("id, timezone, locale, birth_date, phase, goal, ai_enabled").not("onboarding_completed_at", "is", null).limit(20000),
    db.from("subscriptions").select("user_id, current_period_end").in("status", ["active", "trialing"]),
  ]);
  const active = new Set((subs ?? []).filter((s) => !s.current_period_end || new Date(s.current_period_end) > now).map((s) => s.user_id as string));
  const aiOk = await aiAllowedForBackground();
  const requests: { custom_id: string; params: MessageCreateParamsNonStreaming }[] = [];

  for (const p of (profiles ?? []) as DueProfile[]) {
    const tz = p.timezone || "Europe/Lisbon";
    const today = todayIn(tz, now);
    if (weekday(today) !== 0 || hourIn(tz, now) < 19 || !active.has(p.id)) continue;
    try {
      const prepared = await prepareWeeklyReport(db, p, today);
      if (!prepared) continue;
      result.prepared++;
      if (aiOk && p.ai_enabled && prepared.stats.daysLogged > 0) {
        requests.push({ custom_id: customId(p.id, prepared.week), params: reportRequest(prepared.locale, prepared.input) });
      }
    } catch {
      result.errors++;
    }
  }

  if (requests.length) {
    try {
      // Os lotes aceitam até 100 000 pedidos; aqui ficam em blocos de 1000.
      for (let i = 0; i < requests.length; i += 1000) {
        const chunk = requests.slice(i, i + 1000);
        const batch = await getAnthropic().messages.batches.create({ requests: chunk });
        await db.from("ai_batches").insert({ id: batch.id, kind: "weekly_report", status: "pending", request_count: chunk.length });
        result.queued += chunk.length;
      }
    } catch (e) {
      logAiError("weekly_report", e);
      result.errors++;
    }
  }
  return result;
}

/** Recolhe os lotes terminados. Cada resposta é validada; se falhar, fica o texto modelo. */
export async function collectBatches(db: SupabaseClient): Promise<number> {
  const { data: pending } = await db.from("ai_batches").select("id").eq("status", "pending").eq("kind", "weekly_report");
  let collected = 0;
  for (const b of pending ?? []) {
    const batch = await getAnthropic().messages.batches.retrieve(b.id);
    if (batch.processing_status !== "ended") continue;
    for await (const r of await getAnthropic().messages.batches.results(b.id)) {
      const { userId, week } = parseCustomId(r.custom_id);
      if (r.result.type !== "succeeded") continue;
      const msg = r.result.message;
      await recordUsage({ userId, feature: "weekly_report", usage: msg.usage, model: msg.model, stopReason: msg.stop_reason, batch: true }).catch(() => null);
      // Verificar o motivo de paragem antes de ler o conteúdo.
      if (msg.stop_reason !== "end_turn") continue;
      const text = msg.content.find((c) => c.type === "text");
      if (!text || text.type !== "text") continue;
      let parsed: z.infer<typeof reportSchema>;
      try {
        parsed = reportSchema.parse(JSON.parse(text.text));
      } catch {
        continue;
      }
      const { data: row } = await db.from("insights").select("id, data").eq("user_id", userId).eq("week_start", week).eq("kind", "weekly_report").maybeSingle();
      if (!row) continue;
      await db
        .from("insights")
        .update({ text: parsed.texto, data: { ...(row.data as object), title: parsed.titulo, suggestion: parsed.sugestao, source: "ai" } })
        .eq("id", row.id);
      collected++;
    }
    await db.from("ai_batches").update({ status: "done", finished_at: new Date().toISOString() }).eq("id", b.id);
  }
  return collected;
}
