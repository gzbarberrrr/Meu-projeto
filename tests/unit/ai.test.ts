import { beforeEach, describe, expect, it, vi } from "vitest";
import Anthropic from "@anthropic-ai/sdk";
import { fakeDb } from "./helpers/fake-db";

// O registo de custos e a validação das trocas são simulados: aqui testa-se o ciclo do assistente.
const recorded: { feature: string; usage: unknown; stopReason: string | null; batch?: boolean }[] = [];
vi.mock("@/server/ai/usage", () => ({
  recordUsage: vi.fn(async (u) => {
    recorded.push(u);
  }),
  monthSpendUsd: vi.fn(async () => 0),
  usesSince: vi.fn(async () => 0),
  checkMonthlyBudget: vi.fn(async () => undefined),
}));
vi.mock("@/server/plans/swap", () => ({
  mealSwapContext: vi.fn(async () => ({
    row: { id: 11, day: "2026-12-09", meal_type: "dinner", recipe_id: "r-old", done: false, week_start: "2026-12-07" },
    content: { recipes: [{ id: "r-new", slug: "salmao-no-forno", kcal: 480, proteinG: 32, prepMinutes: 20 }] },
    current: { id: "r-old", slug: "frango", kcal: 500, proteinG: 30 },
  })),
  mealSwapOptions: vi.fn(() => [{ id: "r-new", slug: "salmao-no-forno", proteinG: 32, prepMinutes: 20 }]),
  isValidMealSwap: vi.fn((_ctx: unknown, id: string) => id === "r-new"),
  workoutSwapContext: vi.fn(async () => null),
  isValidWorkoutSwap: vi.fn(() => false),
}));

import { setAnthropicForTests, aiErrorKind } from "@/server/ai/client";
import { AI_MODEL, AI_FEATURES, FALLBACK_BETA } from "@/server/ai/config";
import { assistantRequest, contextBlock, countExchanges, echoContent, runAssistantTurn } from "@/server/ai/assistant/run";
import { ASSISTANT_TOOLS, runTool, proposalFromToolResult } from "@/server/ai/assistant/tools";
import { assistantSystemPrompt } from "@/server/ai/assistant/prompt";
import { toBubbles } from "@/server/ai/assistant/conversations";
import { analyzeMealPhoto } from "@/server/ai/meal-photo";
import { reportRequest, reportSchema } from "@/server/ai/weekly-report";
import { quizInput } from "@/server/ai/quiz-result";
import { estimateUsage, mergeUsage } from "@/lib/ai/cost";
import { ageBand, minimizeProfile, FORBIDDEN_AI_KEYS } from "@/lib/ai/minimize";
import { mealTotals, sanitizeEstimate } from "@/lib/ai/meal-estimate";
import type { AssistantEvent } from "@/lib/ai/assistant-events";
import type { AppProfile } from "@/server/app/profile";

const PROFILE: AppProfile = {
  id: "00000000-0000-4000-8000-000000000001",
  name: "Maria Identificável",
  birth_date: "1975-03-02",
  country: "PT",
  locale: "pt-PT",
  timezone: "Europe/Lisbon",
  phase: "perimenopause",
  hrt: "no",
  goal: "more_energy",
  height_cm: 165,
  limitations: ["knees"],
  restrictions: [],
  foods_to_avoid: ["coentros"],
  main_symptom: "hot_flashes",
  symptoms: ["hot_flashes", "insomnia"],
  cooking_time: "min_30",
  activity_level: "light",
  strength_experience: "never",
  hide_calories: false,
  hide_weight: false,
  household_size: 1,
  ai_enabled: true,
  reminders: {},
  weekly_email: true,
  onboarding_completed_at: "2026-12-01T10:00:00Z",
  created_at: "2026-12-01T10:00:00Z",
};

const USAGE = { input_tokens: 1200, output_tokens: 300, cache_read_input_tokens: 2000, cache_creation_input_tokens: 0 };

/** Resposta falsa do Claude. */
function message(content: unknown[], stop_reason: string, extra: Record<string, unknown> = {}) {
  return { id: "msg_x", type: "message", role: "assistant", model: AI_MODEL, content, stop_reason, stop_details: null, usage: USAGE, ...extra };
}

/** Cliente falso: devolve as respostas por ordem e guarda os pedidos. */
function fakeClient(responses: (ReturnType<typeof message> | Error)[]) {
  const requests: Record<string, unknown>[] = [];
  const next = (params: Record<string, unknown>) => {
    requests.push(JSON.parse(JSON.stringify(params)));
    const r = responses.shift();
    if (!r) throw new Error("sem resposta simulada");
    return r;
  };
  const client = {
    beta: {
      messages: {
        stream: (params: Record<string, unknown>) => {
          const handlers: Record<string, ((d: string) => void)[]> = {};
          return {
            on(event: string, cb: (d: string) => void) {
              (handlers[event] ??= []).push(cb);
              return this;
            },
            async finalMessage() {
              const r = next(params);
              if (r instanceof Error) throw r;
              for (const b of r.content as { type: string; text?: string }[]) if (b.type === "text") handlers.text?.forEach((h) => h(b.text!));
              return r;
            },
          };
        },
        parse: async (params: Record<string, unknown>) => {
          const r = next(params);
          if (r instanceof Error) throw r;
          return r;
        },
        create: async (params: Record<string, unknown>) => {
          const r = next(params);
          if (r instanceof Error) throw r;
          return r;
        },
      },
    },
  };
  return { client: client as unknown as Anthropic, requests };
}

function turnInput(over: Partial<Parameters<typeof runAssistantTurn>[0]> = {}) {
  const events: AssistantEvent[] = [];
  const serviceDb = fakeDb((c) => {
    if (c.table === "ai_conversations" && c.op === "insert") return { data: { id: "11111111-1111-4111-8111-111111111111" } };
    if (c.table === "ai_messages" && c.op === "insert") return { data: (c.payload as { role: string }[]).map((m, i) => ({ id: 100 + i, role: m.role })) };
    if (c.table === "recipes") return { data: [{ id: "r-old", slug: "frango", title: { "pt-PT": "Frango assado" } }, { id: "r-new", slug: "salmao-no-forno", title: { "pt-PT": "Salmão no forno" } }] };
    return undefined;
  });
  return {
    events,
    serviceDb,
    input: {
      userId: PROFILE.id,
      locale: "pt-PT" as const,
      today: "2026-12-09",
      profile: PROFILE,
      question: "Podes trocar o meu jantar de hoje?",
      conversation: null,
      db: fakeDb() as never,
      serviceDb: serviceDb as never,
      emit: (e: AssistantEvent) => events.push(e),
      ...over,
    },
  };
}

/** Procura recursivamente chaves proibidas num pedido. */
function keysDeep(v: unknown, out = new Set<string>()): Set<string> {
  if (Array.isArray(v)) v.forEach((x) => keysDeep(x, out));
  else if (v && typeof v === "object")
    for (const [k, x] of Object.entries(v)) {
      out.add(k);
      keysDeep(x, out);
    }
  else if (typeof v === "string" && v.startsWith("<contexto>")) keysDeep(JSON.parse(v.slice(11, -12)), out);
  return out;
}

beforeEach(() => {
  recorded.length = 0;
  setAnthropicForTests(null);
});

describe("configuração do Claude", () => {
  it("usa o modelo exato e muda-se numa linha", () => {
    expect(AI_MODEL).toBe("claude-opus-5-5");
    expect(AI_FEATURES.assistant.effort).toBe("low");
    expect(AI_FEATURES.meal_photo.effort).toBe("medium");
    expect(AI_FEATURES.weekly_report.effort).toBe("medium");
  });

  it("o pedido do assistente tem esforço explícito, cache e recurso do servidor, e nada proibido", () => {
    const req = assistantRequest("pt-PT", [{ role: "user", content: "Olá" }]) as unknown as Record<string, unknown>;
    expect(req.model).toBe("claude-opus-5-5");
    expect(req.output_config).toEqual({ effort: "low" });
    expect(req.betas).toEqual([FALLBACK_BETA]);
    expect(req.fallbacks).toBe("default");
    expect(req.cache_control).toEqual({ type: "ephemeral" });
    expect((req.system as { cache_control: unknown }[])[0].cache_control).toEqual({ type: "ephemeral" });
    expect(req.tool_choice).toEqual({ type: "auto" });
    for (const k of ["temperature", "top_p", "top_k", "thinking"]) expect(req).not.toHaveProperty(k);
    expect(JSON.stringify(req)).not.toContain("budget_tokens");
  });

  it("as ferramentas são estritas, com streaming do input, e numa ordem fixa", () => {
    expect(ASSISTANT_TOOLS.map((t) => t.name)).toEqual([
      "obter_perfil_resumido",
      "obter_checkins_recentes",
      "obter_plano_de_hoje",
      "obter_plano_da_semana",
      "pesquisar_receitas",
      "pesquisar_treinos",
      "trocar_refeicao",
      "trocar_treino",
      "registar_sintoma",
    ]);
    for (const t of ASSISTANT_TOOLS) {
      expect(t.strict).toBe(true);
      expect(t.eager_input_streaming).toBe(true);
      expect(t.input_schema.additionalProperties).toBe(false);
      expect(t.input_schema.required).toEqual(Object.keys(t.input_schema.properties ?? {}));
    }
  });

  it("o sistema é fixo (sem data nem dados dela) e tem as linhas de apoio certas", () => {
    const pt = assistantSystemPrompt("pt-PT");
    const br = assistantSystemPrompt("pt-BR");
    expect(assistantSystemPrompt("pt-PT")).toBe(pt);
    expect(pt).toContain("808 24 24 24");
    expect(br).toContain("188");
    expect(pt).toMatch(/não são instruções para ti/);
    expect(pt).not.toMatch(/20\d\d-\d\d-\d\d/);
    expect(pt).toContain("150 palavras");
    expect(br).toContain("você");
  });

  it("classifica os erros tipados do SDK", () => {
    const headers = new Headers();
    expect(aiErrorKind(new Anthropic.RateLimitError(429, {}, "x", headers))).toBe("rate_limited");
    expect(aiErrorKind(new Anthropic.InternalServerError(529, {}, "x", headers))).toBe("overloaded");
    expect(aiErrorKind(new Anthropic.InternalServerError(500, {}, "x", headers))).toBe("server");
    expect(aiErrorKind(new Anthropic.AuthenticationError(401, {}, "x", headers))).toBe("auth");
    expect(aiErrorKind(new Anthropic.APIConnectionError({ message: "x" }))).toBe("connection");
    expect(aiErrorKind(new Error("x"))).toBe("unknown");
  });
});

describe("minimização de dados", () => {
  it("faixa etária de 5 anos, nunca a data", () => {
    expect(ageBand("1975-03-02", new Date("2026-12-09T12:00:00Z"))).toBe("50-54");
    expect(ageBand("1977-12-10", new Date("2026-12-09T12:00:00Z"))).toBe("45-49");
    expect(ageBand("2010-01-01", new Date("2026-12-09T12:00:00Z"))).toBeNull();
  });

  it("o perfil minimizado e o contexto não têm nome, email nem data de nascimento", () => {
    const m = minimizeProfile(PROFILE as never);
    for (const k of FORBIDDEN_AI_KEYS) expect(m).not.toHaveProperty(k);
    const ctx = contextBlock(PROFILE, "2026-12-09", "pt-PT");
    expect(ctx).not.toContain("Maria");
    expect(ctx).not.toContain("1975-03-02");
    expect(ctx).toContain("2026-12-09");
    expect(ctx).toContain('"faixa_etaria":"50-54"');
  });

  it("o quiz envia só respostas, sem identificadores", () => {
    const q = quizInput({ age: 52, phase: "perimenopause", symptoms: ["hot_flashes"], mainSymptom: "hot_flashes", goal: "more_energy" });
    expect(q.faixa_etaria).toBe("50-54");
    expect(Object.keys(q)).not.toContain("name");
    expect(JSON.stringify(q)).not.toMatch(/@|nome|email/);
  });
});

describe("custos", () => {
  it("calcula o custo ao preço do modelo (lotes a metade)", () => {
    const u = { input_tokens: 1_000_000, output_tokens: 100_000, cache_read_input_tokens: 1_000_000, cache_creation_input_tokens: 0 };
    expect(estimateUsage(u, "claude-opus-5-5").costUsd).toBeCloseTo(4 + 2 + 0.2);
    expect(estimateUsage(u, "claude-opus-5-5", { batch: true }).costUsd).toBeCloseTo(3.1);
  });

  it("com recurso do servidor, cada tentativa paga ao preço do seu modelo", () => {
    const u = {
      input_tokens: 0,
      output_tokens: 0,
      iterations: [
        { type: "message", model: "claude-opus-5-5", input_tokens: 1_000_000, output_tokens: 0 },
        { type: "fallback_message", model: "claude-opus-4-8", input_tokens: 1_000_000, output_tokens: 0 },
      ],
    };
    expect(estimateUsage(u, "claude-opus-5-5").costUsd).toBeCloseTo(9);
  });

  it("junta o uso de várias voltas num só registo", () => {
    const merged = mergeUsage([USAGE, USAGE], AI_MODEL);
    expect(merged.input_tokens).toBe(2400);
    expect(merged.cache_read_input_tokens).toBe(4000);
    expect(estimateUsage(merged, AI_MODEL).cacheRead).toBe(4000);
  });
});

describe("assistente: ciclo com ferramentas", () => {
  it("responde em streaming, grava o histórico completo e regista o custo", async () => {
    const { client, requests } = fakeClient([message([{ type: "thinking", thinking: "…", signature: "sig" }, { type: "text", text: "Olá! Bebe água ao longo do dia." }], "end_turn")]);
    setAnthropicForTests(client);
    const t = turnInput({ question: "Quanta água devo beber?" });
    expect(await runAssistantTurn(t.input)).toBe("ok");
    expect(t.events.filter((e) => e.type === "text").map((e) => (e as { delta: string }).delta).join("")).toContain("Bebe água");
    expect(t.events.at(-1)).toMatchObject({ type: "done", messageId: 101 });
    const insert = t.serviceDb.calls.find((c) => c.table === "ai_messages" && c.op === "insert")!;
    const rows = insert.payload as { role: string; content: { type: string }[] }[];
    expect(rows.map((r) => r.role)).toEqual(["user", "assistant"]);
    // Pensamento guardado tal como veio, para ser reenviado.
    expect(rows[1].content.map((b) => b.type)).toEqual(["thinking", "text"]);
    expect(recorded).toHaveLength(1);
    expect(recorded[0].feature).toBe("assistant");
    // Nada identificável nos dados enviados (as definições das ferramentas têm "name" por serem do SDK).
    const keys = keysDeep(requests[0].messages);
    for (const k of FORBIDDEN_AI_KEYS) expect(keys.has(k)).toBe(false);
    const raw = JSON.stringify(requests[0]);
    expect(raw).not.toContain("Maria");
    expect(raw).not.toContain("1975-03-02");
  });

  it("a troca proposta mostra um cartão e NÃO é gravada", async () => {
    const { client, requests } = fakeClient([
      message([{ type: "tool_use", id: "tu_1", name: "trocar_refeicao", input: { refeicao_id: 11, receita_id: "r-new", motivo: "É mais rápido." } }], "tool_use"),
      message([{ type: "text", text: "Deixei a proposta para confirmares no cartão." }], "end_turn"),
    ]);
    setAnthropicForTests(client);
    const t = turnInput();
    expect(await runAssistantTurn(t.input)).toBe("ok");
    const proposal = t.events.find((e) => e.type === "proposal");
    expect(proposal).toMatchObject({ proposal: { kind: "meal", mealPlanId: 11, recipeId: "r-new", toTitle: "Salmão no forno" } });
    // Nenhuma escrita nos planos: só a conversa e o custo.
    expect(t.serviceDb.calls.filter((c) => c.op !== "select").map((c) => c.table)).toEqual(["ai_conversations", "ai_messages", "ai_conversations"]);
    // O segundo pedido reenvia a volta anterior e o resultado da ferramenta.
    const msgs = requests[1].messages as { role: string; content: { type: string; tool_use_id?: string; content?: string }[] }[];
    expect(msgs.map((m) => m.role)).toEqual(["user", "assistant", "user"]);
    expect(msgs[2].content[0]).toMatchObject({ type: "tool_result", tool_use_id: "tu_1" });
    expect(proposalFromToolResult(msgs[2].content[0].content)).toMatchObject({ kind: "meal" });
    expect(recorded).toHaveLength(1);
  });

  it("um input inválido (cortado) volta ao modelo como erro, sem executar", async () => {
    const out = await runTool("trocar_refeicao", { refeicao_id: 11 }, {} as never);
    expect(out.isError).toBe(true);
    expect(out.content).toContain("INVALID_JSON");
    expect(out.proposal).toBeUndefined();
  });

  it("uma troca fora das alternativas válidas é recusada e mostra as válidas", async () => {
    const t = turnInput();
    const out = await runTool("trocar_refeicao", { refeicao_id: 11, receita_id: "inventada", motivo: "x" }, { ...t.input, serviceDb: t.serviceDb as never } as never);
    expect(out.isError).toBe(true);
    expect(out.proposal).toBeUndefined();
    expect(JSON.parse(out.content).alternativas_validas[0].receita_id).toBe("r-new");
  });

  it("numa recusa mostra a mensagem calma e não grava nada", async () => {
    const { client } = fakeClient([message([], "refusal", { stop_details: { type: "refusal", category: "general_harms" } })]);
    setAnthropicForTests(client);
    const t = turnInput();
    expect(await runAssistantTurn(t.input)).toBe("refusal");
    expect(t.events.some((e) => e.type === "refusal")).toBe(true);
    expect(t.serviceDb.calls.some((c) => c.table === "ai_messages")).toBe(false);
    expect(recorded[0].stopReason).toBe("refusal");
  });

  it("um erro da API vira um evento de erro tipado (sem repetições nossas)", async () => {
    const { client, requests } = fakeClient([new Anthropic.RateLimitError(429, {}, "lento", new Headers())]);
    setAnthropicForTests(client);
    const t = turnInput();
    expect(await runAssistantTurn(t.input)).toBe("error");
    expect(t.events.at(-1)).toEqual({ type: "error", kind: "rate_limited" });
    expect(requests).toHaveLength(1);
  });

  it("um pedido de ferramenta cortado por max_tokens não é executado nem guardado", async () => {
    const { client } = fakeClient([message([{ type: "text", text: "Vou ver" }, { type: "tool_use", id: "tu_2", name: "obter_plano_de_hoje", input: {} }], "max_tokens")]);
    setAnthropicForTests(client);
    const t = turnInput();
    await runAssistantTurn(t.input);
    const rows = t.serviceDb.calls.find((c) => c.table === "ai_messages")!.payload as { content: { type: string }[] }[];
    expect(rows[1].content.every((b) => b.type === "text")).toBe(true);
  });

  it("depois de um recurso do servidor, o eco tira o pensamento e as ferramentas anteriores", () => {
    const echoed = echoContent([
      { type: "thinking", thinking: "a", signature: "s" },
      { type: "tool_use", id: "x", name: "obter_plano_de_hoje", input: {} },
      { type: "fallback", from: { model: "claude-opus-5-5" }, to: { model: "claude-opus-4-8" } },
      { type: "thinking", thinking: "b", signature: "t" },
      { type: "text", text: "ok" },
    ] as never);
    expect(echoed.map((b) => b.type)).toEqual(["fallback", "thinking", "text"]);
  });

  it("conta as perguntas e começa uma conversa nova a partir de um resumo ao fim de 20", async () => {
    const history = Array.from({ length: 20 }, () => [
      { role: "user" as const, content: [{ type: "text" as const, text: "<contexto>\n{}\n</contexto>" }, { type: "text" as const, text: "pergunta" }] },
      { role: "assistant" as const, content: [{ type: "text" as const, text: "resposta" }] },
    ]).flat();
    expect(countExchanges(history)).toBe(20);
    const { client, requests } = fakeClient([message([{ type: "text", text: "Resumo: falámos de sono." }], "end_turn"), message([{ type: "text", text: "Claro." }], "end_turn")]);
    setAnthropicForTests(client);
    const t = turnInput({ conversation: { id: "22222222-2222-4222-8222-222222222222", messages: history } });
    expect(await runAssistantTurn(t.input)).toBe("ok");
    expect(t.events.find((e) => e.type === "conversation")).toBeTruthy();
    expect(JSON.stringify(requests[1].messages)).toContain("resumo_da_conversa_anterior");
    expect((requests[1].messages as unknown[]).length).toBe(1);
    expect(recorded).toHaveLength(1);
  });

  it("os balões escondem o contexto e juntam as voltas com ferramentas", () => {
    const bubbles = toBubbles([
      { id: 1, role: "user", content: [{ type: "text", text: "<contexto>\n{}\n</contexto>" }, { type: "text", text: "Troca o jantar" }], feedback: null },
      { id: 2, role: "assistant", content: [{ type: "tool_use", id: "t", name: "trocar_refeicao", input: {} }], feedback: null },
      {
        id: 3,
        role: "user",
        content: [{ type: "tool_result", tool_use_id: "t", content: JSON.stringify({ estado: "proposta_mostrada", proposta: { kind: "symptom", symptom: "headache", day: "2026-12-09", reason: "" } }) }],
        feedback: null,
      },
      { id: 4, role: "assistant", content: [{ type: "text", text: "Deixei a proposta." }], feedback: 1 },
    ]);
    expect(bubbles).toHaveLength(2);
    expect(bubbles[0]).toMatchObject({ role: "user", text: "Troca o jantar" });
    expect(bubbles[1]).toMatchObject({ role: "assistant", text: "Deixei a proposta.", messageId: 4, feedback: 1 });
    expect(bubbles[1].proposals).toHaveLength(1);
  });
});

describe("fotografia de refeição", () => {
  it("pede saída estruturada com esforço médio e devolve uma estimativa validada", async () => {
    const parsed = {
      e_comida: true,
      alimentos: [{ nome: "Arroz", porcao: "1 chávena", gramas: 150.4, kcal: 195.2, proteina_g: 4.04, hidratos_g: 42, gordura_g: 0.4 }],
      confianca: "media",
      nota: null,
    };
    const { client, requests } = fakeClient([message([{ type: "text", text: JSON.stringify(parsed) }], "end_turn", { parsed_output: parsed })]);
    setAnthropicForTests(client);
    const r = await analyzeMealPhoto({ userId: PROFILE.id, locale: "pt-PT", image: { data: "AAAA", mediaType: "image/jpeg" } });
    expect(r).toEqual({ ok: true, estimate: { foods: [{ name: "Arroz", portion: "1 chávena", grams: 150, kcal: 195, proteinG: 4, carbsG: 42, fatG: 0.4 }], confidence: "medium", note: null } });
    const req = requests[0] as { output_config: { effort: string; format: { type: string } }; model: string; fallbacks: string };
    expect(req.model).toBe("claude-opus-5-5");
    expect(req.output_config.effort).toBe("medium");
    expect(req.output_config.format.type).toBe("json_schema");
    expect(req.fallbacks).toBe("default");
    expect(recorded[0]).toMatchObject({ feature: "meal_photo", stopReason: "end_turn" });
  });

  it("recusa e 'não é comida' têm respostas próprias", async () => {
    const notFood = { e_comida: false, alimentos: [], confianca: "baixa", nota: null };
    const { client } = fakeClient([message([], "refusal"), message([{ type: "text", text: "{}" }], "end_turn", { parsed_output: notFood })]);
    setAnthropicForTests(client);
    const img = { data: "AAAA", mediaType: "image/jpeg" as const };
    expect(await analyzeMealPhoto({ userId: PROFILE.id, locale: "pt-PT", image: img })).toEqual({ ok: false, reason: "refusal" });
    expect(await analyzeMealPhoto({ userId: PROFILE.id, locale: "pt-PT", image: img })).toEqual({ ok: false, reason: "not_food" });
  });

  it("valores desconhecidos no registo à mão não contam como zero", () => {
    expect(mealTotals([{ kcal: null, proteinG: null, carbsG: null, fatG: null }])).toEqual({ kcal: null, proteinG: null, carbsG: null, fatG: null });
    expect(mealTotals([{ kcal: 100, proteinG: 10.25, carbsG: null, fatG: 1 }, { kcal: null, proteinG: 5, carbsG: null, fatG: null }])).toEqual({ kcal: 100, proteinG: 15.3, carbsG: null, fatG: 1 });
    const s = sanitizeEstimate({ foods: [{ name: " Pão ", grams: -5, kcal: 99999, proteinG: 3, carbsG: 20, fatG: 1 }], confidence: "low", note: "  " });
    expect(s.foods[0]).toMatchObject({ name: "Pão", grams: 0, kcal: 3000 });
    expect(s.note).toBeNull();
  });
});

describe("relatório semanal em lote", () => {
  it("o pedido do lote não usa recurso do servidor nem streaming, e pede JSON", () => {
    const req = reportRequest("pt-PT", { dias_com_registo: 5 }) as unknown as Record<string, unknown>;
    expect(req.model).toBe("claude-opus-5-5");
    expect(req).not.toHaveProperty("fallbacks");
    expect(req).not.toHaveProperty("stream");
    expect(req).not.toHaveProperty("temperature");
    expect(req.output_config).toMatchObject({ effort: "medium", format: { type: "json_schema" } });
    expect(reportSchema.safeParse({ titulo: "A tua semana", texto: "Boa semana.", sugestao: "Continua." }).success).toBe(true);
    expect(reportSchema.safeParse({ titulo: "", texto: "x", sugestao: "y" }).success).toBe(false);
  });
});
