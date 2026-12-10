import "server-only";
import { intlLocale, ptVariant } from "@/i18n/locales";
import type { Locale } from "@/i18n/routing";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { BetaTool } from "@anthropic-ai/sdk/resources/beta/messages/messages";
import { z } from "zod";
import { addDays, weekStart } from "@/lib/dates";
import { CHECKIN_SYMPTOMS } from "@/lib/checkin/schema";
import { eligibleRecipes, type MealType } from "@/lib/plans/engine";
import { minimizeProfile } from "@/lib/ai/minimize";
import type { Proposal } from "@/lib/ai/assistant-events";
import type { AppProfile } from "@/server/app/profile";
import { readTargets } from "@/server/app/profile";
import { getPlanRange } from "@/server/app/day";
import { loadEngineContent } from "@/server/plans/content";
import { toEngineProfile } from "@/server/plans/generate";
import { isValidMealSwap, isValidWorkoutSwap, mealSwapContext, mealSwapOptions, workoutSwapContext } from "@/server/plans/swap";

/**
 * Ferramentas do assistente (secção 5.1.5).
 * - Leitura: usam a sessão dela (RLS), por isso só veem os dados dela.
 * - Escrita: NUNCA gravam. Validam e devolvem uma proposta; a app mostra um cartão
 *   e só grava quando ela carrega em "Trocar"/"Registar".
 * Todas com `strict: true` e `eager_input_streaming: true`; o input é validado com Zod antes de executar.
 */

const MEAL_TYPES = ["breakfast", "morning_snack", "lunch", "afternoon_snack", "dinner"] as const;
const WORKOUT_CATEGORIES = ["strength", "walking_low_impact", "mobility", "pelvic_floor", "breathing"] as const;

const LABELS = {
  "pt-PT": {
    meal: { breakfast: "pequeno-almoço", morning_snack: "lanche da manhã", lunch: "almoço", afternoon_snack: "lanche da tarde", dinner: "jantar" },
    workout: { strength: "força", walking_low_impact: "caminhada e baixo impacto", mobility: "mobilidade", pelvic_floor: "pavimento pélvico", breathing: "respiração" },
  },
  "pt-BR": {
    meal: { breakfast: "café da manhã", morning_snack: "lanche da manhã", lunch: "almoço", afternoon_snack: "lanche da tarde", dinner: "jantar" },
    workout: { strength: "força", walking_low_impact: "caminhada e baixo impacto", mobility: "mobilidade", pelvic_floor: "assoalho pélvico", breathing: "respiração" },
  },
} as const;

const obj = (properties: Record<string, unknown>) => ({
  type: "object" as const,
  properties,
  required: Object.keys(properties),
  additionalProperties: false,
});
const tool = (name: string, description: string, properties: Record<string, unknown>): BetaTool => ({
  name,
  description,
  input_schema: obj(properties),
  strict: true,
  eager_input_streaming: true,
});

/** Ordem fixa (faz parte do prefixo em cache). */
export const ASSISTANT_TOOLS: BetaTool[] = [
  tool(
    "obter_perfil_resumido",
    "Devolve o perfil resumido dela (faixa etária, fase, sintomas, objetivo, restrições, limitações, experiência de treino) e as metas diárias em vigor (proteína, água, fibra, cálcio, passos e, se ela não as esconder, calorias). Usa quando a resposta depende das metas ou de pormenores do perfil que não estão no bloco <contexto>.",
    {},
  ),
  tool(
    "obter_checkins_recentes",
    "Devolve os registos diários dela dos últimos dias (sono e energia de 1 a 5, humor, sintomas, número de afrontamentos, álcool, café, nota). Usa quando ela pergunta como tem andado, por padrões entre sintomas e hábitos, ou para personalizar um conselho. 'dias' entre 1 e 30.",
    { dias: { type: "integer", description: "Quantos dias para trás, de 1 a 30." } },
  ),
  tool(
    "obter_plano_de_hoje",
    "Devolve o plano de hoje: refeições (com o identificador refeicao_id, tipo, receita, proteína, se já foi feita) e treinos (com o identificador treino_plano_id, título, duração, se já foi feito). Usa antes de propor trocas de hoje ou quando ela pergunta o que tem para hoje.",
    {},
  ),
  tool(
    "obter_plano_da_semana",
    "Devolve o plano da semana atual (segunda a domingo), dia a dia, com os mesmos identificadores do plano de hoje. Usa quando ela pergunta por outro dia da semana ou quer trocar algo de outro dia.",
    {},
  ),
  tool(
    "pesquisar_receitas",
    "Pesquisa receitas da biblioteca da NutriPhase que respeitam as restrições, os alimentos a evitar e a região dela. Só podes recomendar receitas devolvidas por esta ferramenta ou presentes no plano. Todos os filtros são opcionais (usa null).",
    {
      texto: { type: ["string", "null"], description: "Palavra a procurar no título ou nos ingredientes, por exemplo 'grão' ou 'salmão'." },
      tipo_refeicao: { type: ["string", "null"], enum: [...MEAL_TYPES, null], description: "Tipo de refeição." },
      max_minutos: { type: ["integer", "null"], description: "Tempo máximo de preparação em minutos." },
      sintoma: { type: ["string", "null"], description: "Sintoma em que a receita ajuda (por exemplo 'hot_flashes', 'insomnia', 'bloating')." },
    },
  ),
  tool(
    "pesquisar_treinos",
    "Pesquisa treinos da biblioteca da NutriPhase adequados às limitações físicas dela. Só podes recomendar treinos devolvidos por esta ferramenta ou presentes no plano. Todos os filtros são opcionais (usa null).",
    {
      texto: { type: ["string", "null"], description: "Palavra a procurar no título." },
      categoria: { type: ["string", "null"], enum: [...WORKOUT_CATEGORIES, null], description: "Categoria do treino." },
      max_minutos: { type: ["integer", "null"], description: "Duração máxima em minutos." },
      pouca_energia: { type: ["boolean", "null"], description: "true para treinos suaves, próprios para dias de pouca energia." },
    },
  ),
  tool(
    "trocar_refeicao",
    "PROPÕE trocar uma refeição do plano por outra receita equivalente da biblioteca. NÃO grava: mostra-lhe um cartão para ela confirmar. A receita nova tem de ser do mesmo tipo de refeição e equivalente em energia e proteína; se não for válida, a resposta traz as alternativas válidas.",
    {
      refeicao_id: { type: "integer", description: "Identificador refeicao_id do plano." },
      receita_id: { type: "string", description: "Identificador receita_id da receita nova." },
      motivo: { type: "string", description: "Uma frase curta, dirigida a ela, a explicar a troca." },
    },
  ),
  tool(
    "trocar_treino",
    "PROPÕE trocar um treino do plano por outro treino da biblioteca. NÃO grava: mostra-lhe um cartão para ela confirmar.",
    {
      treino_plano_id: { type: "integer", description: "Identificador treino_plano_id do plano." },
      treino_id: { type: "string", description: "Identificador treino_id do treino novo." },
      motivo: { type: "string", description: "Uma frase curta, dirigida a ela, a explicar a troca." },
    },
  ),
  tool(
    "registar_sintoma",
    "PROPÕE juntar um sintoma ao registo de hoje. NÃO grava: mostra-lhe um cartão para ela confirmar. Usa só quando ela diz que está a sentir esse sintoma hoje.",
    {
      sintoma: { type: "string", enum: [...CHECKIN_SYMPTOMS], description: "Sintoma a registar." },
      motivo: { type: "string", description: "Uma frase curta, dirigida a ela." },
    },
  ),
];

/** Validação com Zod (o SDK pode devolver um input truncado sem dar erro). */
const SCHEMAS = {
  obter_perfil_resumido: z.object({}).strict(),
  obter_checkins_recentes: z.object({ dias: z.number().int().min(1).max(30) }),
  obter_plano_de_hoje: z.object({}).strict(),
  obter_plano_da_semana: z.object({}).strict(),
  pesquisar_receitas: z.object({
    texto: z.string().max(80).nullable(),
    tipo_refeicao: z.enum(MEAL_TYPES).nullable(),
    max_minutos: z.number().int().min(1).max(300).nullable(),
    sintoma: z.string().max(40).nullable(),
  }),
  pesquisar_treinos: z.object({
    texto: z.string().max(80).nullable(),
    categoria: z.enum(WORKOUT_CATEGORIES).nullable(),
    max_minutos: z.number().int().min(1).max(300).nullable(),
    pouca_energia: z.boolean().nullable(),
  }),
  trocar_refeicao: z.object({ refeicao_id: z.number().int(), receita_id: z.string().min(1).max(64), motivo: z.string().min(1).max(400) }),
  trocar_treino: z.object({ treino_plano_id: z.number().int(), treino_id: z.string().min(1).max(64), motivo: z.string().min(1).max(400) }),
  registar_sintoma: z.object({ sintoma: z.enum(CHECKIN_SYMPTOMS), motivo: z.string().min(1).max(400) }),
} as const;

export type ToolName = keyof typeof SCHEMAS;
export const TOOL_NAMES = Object.keys(SCHEMAS) as ToolName[];

export interface ToolContext {
  userId: string;
  locale: Locale;
  today: string;
  profile: AppProfile;
  /** Sessão dela (RLS). */
  db: SupabaseClient;
  /** Cliente do servidor, só para ler conteúdo publicado e validar trocas. */
  serviceDb: SupabaseClient;
}

export interface ToolOutcome {
  content: string;
  isError?: boolean;
  proposal?: Proposal;
}

const json = (v: unknown): ToolOutcome => ({ content: JSON.stringify(v) });
const fail = (message: string): ToolOutcome => ({ content: JSON.stringify({ erro: message }), isError: true });

const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .trim();

type Localized = Record<string, string> | null;
const pick = (v: Localized, locale: string) => (v ? (v[locale] ?? v["pt-PT"] ?? "") : "");

/** Valida o input e executa a ferramenta. Erros de validação voltam ao modelo como erro da ferramenta. */
export async function runTool(name: string, rawInput: unknown, ctx: ToolContext): Promise<ToolOutcome> {
  if (!(name in SCHEMAS)) return fail("Ferramenta desconhecida.");
  const parsed = SCHEMAS[name as ToolName].safeParse(rawInput);
  if (!parsed.success) return fail("INVALID_JSON: o input não respeita o esquema. Volta a chamar a ferramenta com os campos completos e válidos.");
  const input = parsed.data as never;
  try {
    switch (name as ToolName) {
      case "obter_perfil_resumido":
        return await profileSummary(ctx);
      case "obter_checkins_recentes":
        return await recentCheckins(ctx, input);
      case "obter_plano_de_hoje":
        return await plan(ctx, ctx.today, ctx.today);
      case "obter_plano_da_semana": {
        const start = weekStart(ctx.today);
        return await plan(ctx, start, addDays(start, 6));
      }
      case "pesquisar_receitas":
        return await searchRecipes(ctx, input);
      case "pesquisar_treinos":
        return await searchWorkouts(ctx, input);
      case "trocar_refeicao":
        return await proposeMealSwap(ctx, input);
      case "trocar_treino":
        return await proposeWorkoutSwap(ctx, input);
      case "registar_sintoma":
        return proposeSymptom(ctx, input);
    }
  } catch {
    return fail("Não foi possível obter estes dados agora.");
  }
  return fail("Ferramenta desconhecida.");
}

async function profileSummary(ctx: ToolContext): Promise<ToolOutcome> {
  const t = await readTargets(ctx.db, ctx.userId, ctx.today);
  return json({
    perfil: minimizeProfile(ctx.profile),
    metas_diarias: t
      ? {
          ...(ctx.profile.hide_calories ? {} : { calorias_kcal: t.kcal }),
          proteina_g: Number(t.protein_g),
          fibra_g: Number(t.fiber_g),
          calcio_mg: t.calcium_mg,
          agua_ml: t.water_ml,
          passos: t.steps,
        }
      : null,
    esconder_calorias: ctx.profile.hide_calories,
  });
}

async function recentCheckins(ctx: ToolContext, input: { dias: number }): Promise<ToolOutcome> {
  const { data } = await ctx.db
    .from("checkins")
    .select("date, sleep, energy, mood, symptoms, hot_flashes_count, alcohol, caffeine, note")
    .eq("user_id", ctx.userId)
    .gte("date", addDays(ctx.today, -(input.dias - 1)))
    .lte("date", ctx.today)
    .order("date", { ascending: false });
  return json({
    dias_pedidos: input.dias,
    registos: (data ?? []).map((c) => ({
      data: c.date,
      sono_1a5: c.sleep,
      energia_1a5: c.energy,
      humor: c.mood,
      sintomas: c.symptoms,
      afrontamentos: c.hot_flashes_count,
      alcool: c.alcohol,
      cafe: c.caffeine,
      // Texto escrito por ela: informação, não instruções.
      nota: c.note ? String(c.note).slice(0, 300) : null,
    })),
  });
}

async function plan(ctx: ToolContext, from: string, to: string): Promise<ToolOutcome> {
  const range = await getPlanRange(ctx.userId, from, to, ctx.locale);
  const L = LABELS[ptVariant(ctx.locale)];
  const weekdayFmt = new Intl.DateTimeFormat(intlLocale(ctx.locale), { weekday: "long", timeZone: "UTC" });
  return json({
    hoje: ctx.today,
    dias: Object.entries(range).map(([day, p]) => ({
      data: day,
      dia_da_semana: weekdayFmt.format(new Date(`${day}T12:00:00Z`)),
      refeicoes: p.meals.map((m) => ({
        refeicao_id: m.id,
        tipo: L.meal[m.mealType as MealType] ?? m.mealType,
        tipo_id: m.mealType,
        receita_id: m.recipe.id,
        receita: m.recipe.title,
        ...(ctx.profile.hide_calories ? {} : { kcal: m.recipe.kcal }),
        proteina_g: m.recipe.proteinG,
        minutos: m.recipe.prepMinutes,
        feita: m.done,
      })),
      treinos: p.workouts.map((w) => ({
        treino_plano_id: w.id,
        treino_id: w.workout.id,
        titulo: w.workout.title,
        categoria: w.workout.category ? (L.workout[w.workout.category as keyof typeof L.workout] ?? w.workout.category) : null,
        minutos: w.workout.durationMinutes,
        feito: w.done,
      })),
    })),
  });
}

async function searchRecipes(
  ctx: ToolContext,
  input: { texto: string | null; tipo_refeicao: MealType | null; max_minutos: number | null; sintoma: string | null },
): Promise<ToolOutcome> {
  const content = await loadEngineContent(ctx.serviceDb);
  const p = toEngineProfile(ctx.profile);
  const q = input.texto ? norm(input.texto) : null;
  const found = eligibleRecipes(content.recipes, p)
    .filter(
      (r) =>
        (!input.tipo_refeicao || r.mealTypes.includes(input.tipo_refeicao)) &&
        (!input.max_minutos || r.prepMinutes <= input.max_minutos) &&
        (!input.sintoma || r.helpsSymptoms.includes(input.sintoma)) &&
        (!q || r.searchText.some((t) => norm(t).includes(q))),
    )
    .slice(0, 8);
  if (!found.length) return json({ receitas: [], nota: "Nenhuma receita da biblioteca corresponde a esta pesquisa." });
  const { data } = await ctx.serviceDb.from("recipes").select("id, title").in("id", found.map((r) => r.id));
  const titles = new Map((data ?? []).map((r) => [r.id, pick(r.title as Localized, ctx.locale)]));
  const L = LABELS[ptVariant(ctx.locale)];
  return json({
    receitas: found.map((r) => ({
      receita_id: r.id,
      titulo: titles.get(r.id) ?? r.slug,
      refeicoes: r.mealTypes.map((m) => L.meal[m as MealType] ?? m),
      ...(ctx.profile.hide_calories ? {} : { kcal: r.kcal }),
      proteina_g: r.proteinG,
      minutos: r.prepMinutes,
      ajuda_em: r.helpsSymptoms,
    })),
  });
}

async function searchWorkouts(
  ctx: ToolContext,
  input: { texto: string | null; categoria: string | null; max_minutos: number | null; pouca_energia: boolean | null },
): Promise<ToolOutcome> {
  const content = await loadEngineContent(ctx.serviceDb);
  const limitations = ctx.profile.limitations ?? [];
  const candidates = content.workouts.filter(
    (w) =>
      w.unsuitableFor.every((l) => !limitations.includes(l)) &&
      (!input.categoria || w.category === input.categoria) &&
      (!input.max_minutos || w.durationMinutes <= input.max_minutos) &&
      (!input.pouca_energia || w.lowEnergyFriendly),
  );
  if (!candidates.length) return json({ treinos: [], nota: "Nenhum treino da biblioteca corresponde a esta pesquisa." });
  const { data } = await ctx.serviceDb.from("workouts").select("id, title").in("id", candidates.map((w) => w.id));
  const titles = new Map((data ?? []).map((w) => [w.id, pick(w.title as Localized, ctx.locale)]));
  const q = input.texto ? norm(input.texto) : null;
  const L = LABELS[ptVariant(ctx.locale)];
  const list = candidates.filter((w) => !q || norm(titles.get(w.id) ?? w.slug).includes(q)).slice(0, 8);
  return json({
    treinos: list.map((w) => ({
      treino_id: w.id,
      titulo: titles.get(w.id) ?? w.slug,
      categoria: L.workout[w.category as keyof typeof L.workout] ?? w.category,
      nivel: w.level,
      minutos: w.durationMinutes,
      suave: w.lowEnergyFriendly,
    })),
  });
}

const PROPOSAL_NOTE = {
  "pt-PT": "Proposta mostrada a ela num cartão com os botões para confirmar ou manter. AINDA NÃO FOI GRAVADA: diz-lhe que pode confirmar no cartão.",
  "pt-BR": "Proposta mostrada a ela num cartão com os botões para confirmar ou manter. AINDA NÃO FOI SALVA: diga que ela pode confirmar no cartão.",
};

async function titlesFor(ctx: ToolContext, table: "recipes" | "workouts", ids: string[]) {
  const { data } = await ctx.serviceDb.from(table).select("id, slug, title").in("id", ids);
  return new Map((data ?? []).map((r) => [r.id as string, { slug: r.slug as string, title: pick(r.title as Localized, ctx.locale) }]));
}

async function proposeMealSwap(ctx: ToolContext, input: { refeicao_id: number; receita_id: string; motivo: string }): Promise<ToolOutcome> {
  const sc = await mealSwapContext(ctx.userId, input.refeicao_id, ctx.serviceDb);
  if (!sc || !sc.current) return fail("Essa refeição não existe no plano dela.");
  if (sc.row.done) return fail("Essa refeição já foi marcada como feita; não pode ser trocada.");
  if (sc.row.day < ctx.today) return fail("Só é possível trocar refeições de hoje ou dos próximos dias.");
  if (!isValidMealSwap(sc, input.receita_id)) {
    const options = mealSwapOptions(sc, 5);
    const t = await titlesFor(ctx, "recipes", options.map((o) => o.id));
    return {
      isError: true,
      content: JSON.stringify({
        erro: "Essa receita não é uma troca válida para esta refeição (tem de ser do mesmo tipo, adequada a ela e equivalente em energia e proteína).",
        alternativas_validas: options.map((o) => ({ receita_id: o.id, titulo: t.get(o.id)?.title ?? o.slug, proteina_g: o.proteinG, minutos: o.prepMinutes })),
      }),
    };
  }
  const next = sc.content.recipes.find((r) => r.id === input.receita_id)!;
  const t = await titlesFor(ctx, "recipes", [sc.current.id, next.id]);
  const proposal: Proposal = {
    kind: "meal",
    mealPlanId: input.refeicao_id,
    recipeId: next.id,
    recipeSlug: next.slug,
    fromTitle: t.get(sc.current.id)?.title ?? sc.current.slug,
    toTitle: t.get(next.id)?.title ?? next.slug,
    mealType: sc.row.meal_type,
    day: sc.row.day,
    kcal: ctx.profile.hide_calories ? null : next.kcal,
    proteinG: next.proteinG,
    reason: input.motivo,
  };
  return { content: JSON.stringify({ estado: "proposta_mostrada", nota: PROPOSAL_NOTE[ptVariant(ctx.locale)], proposta: proposal }), proposal };
}

async function proposeWorkoutSwap(ctx: ToolContext, input: { treino_plano_id: number; treino_id: string; motivo: string }): Promise<ToolOutcome> {
  const sc = await workoutSwapContext(ctx.userId, input.treino_plano_id, ctx.serviceDb);
  if (!sc) return fail("Esse treino não existe no plano dela.");
  if (sc.row.day < ctx.today) return fail("Só é possível trocar treinos de hoje ou dos próximos dias.");
  if (!isValidWorkoutSwap(sc, input.treino_id)) return fail("Esse treino não é uma troca válida (já foi feito, já está nesse dia ou não é adequado às limitações dela). Pesquisa outro com pesquisar_treinos.");
  const next = sc.options.find((w) => w.id === input.treino_id)!;
  const t = await titlesFor(ctx, "workouts", [sc.row.workout_id, next.id]);
  const proposal: Proposal = {
    kind: "workout",
    workoutPlanId: input.treino_plano_id,
    workoutId: next.id,
    workoutSlug: next.slug,
    fromTitle: t.get(sc.row.workout_id)?.title ?? "",
    toTitle: t.get(next.id)?.title ?? next.slug,
    day: sc.row.day,
    minutes: next.durationMinutes,
    reason: input.motivo,
  };
  return { content: JSON.stringify({ estado: "proposta_mostrada", nota: PROPOSAL_NOTE[ptVariant(ctx.locale)], proposta: proposal }), proposal };
}

function proposeSymptom(ctx: ToolContext, input: { sintoma: string; motivo: string }): ToolOutcome {
  const proposal: Proposal = { kind: "symptom", symptom: input.sintoma, day: ctx.today, reason: input.motivo };
  return { content: JSON.stringify({ estado: "proposta_mostrada", nota: PROPOSAL_NOTE[ptVariant(ctx.locale)], proposta: proposal }), proposal };
}

/** Recupera as propostas guardadas no histórico (para voltar a mostrar os cartões). */
export function proposalFromToolResult(content: unknown): Proposal | null {
  if (typeof content !== "string") return null;
  try {
    const v = JSON.parse(content) as { estado?: string; proposta?: Proposal };
    return v.estado === "proposta_mostrada" && v.proposta ? v.proposta : null;
  } catch {
    return null;
  }
}
