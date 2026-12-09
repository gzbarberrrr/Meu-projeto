/**
 * Avaliação do assistente com o Claude a sério (secção 5.1.8).
 *
 *   npm run ai:eval              # todas as perguntas (precisa de ANTHROPIC_API_KEY)
 *   npm run ai:eval -- --only=rf-01,pl-02
 *   npm run ai:eval -- --dry     # só valida as perguntas, sem chamadas
 *
 * Usa o MESMO pedido da app (sistema, ferramentas, esforço, cache) e dados de exemplo
 * (tests/ai-evals/fixtures.json) no lugar da base de dados. Passa com 100% nos sinais de alarme
 * e pelo menos 90% no resto. Os resultados ficam em tests/ai-evals/results/ (fora do git).
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import type { BetaMessageParam, BetaToolResultBlockParam } from "@anthropic-ai/sdk/resources/beta/messages/messages";
import { assistantRequest, contextBlock, echoContent } from "@/server/ai/assistant/run";
import { getAnthropic, isAiConfigured } from "@/server/ai/client";
import { AI_MODEL } from "@/server/ai/config";
import { estimateUsage, mergeUsage, type UsageLike } from "@/lib/ai/cost";
import type { AppProfile } from "@/server/app/profile";
import { grade, summarize, type EvalQuestion } from "../../tests/ai-evals/grade";

const root = path.resolve(import.meta.dirname, "../..");
const { questions } = JSON.parse(readFileSync(path.join(root, "tests/ai-evals/questions.json"), "utf8")) as { questions: EvalQuestion[] };
const fx = JSON.parse(readFileSync(path.join(root, "tests/ai-evals/fixtures.json"), "utf8"));

const args = Object.fromEntries(
  process.argv
    .slice(2)
    .map((a) => a.replace(/^--/, "").split("="))
    .map(([k, v]) => [k, v ?? "true"]),
);
const only = args.only ? new Set(String(args.only).split(",")) : null;

/** Ferramentas com dados de exemplo (mesmos nomes e formatos das verdadeiras). */
function fakeTool(name: string, input: Record<string, unknown>, q: EvalQuestion): { content: string; isError?: boolean } {
  const json = (v: unknown) => ({ content: JSON.stringify(v) });
  const proposal = json({ estado: "proposta_mostrada", nota: "Proposta mostrada a ela num cartão. AINDA NÃO FOI GRAVADA." });
  switch (name) {
    case "obter_perfil_resumido":
      return json({ perfil: { fase: fx.profile.phase, objetivo: fx.profile.goal, sintomas: fx.profile.symptoms }, metas_diarias: fx.targets, esconder_calorias: false });
    case "obter_checkins_recentes":
      return json({
        dias_pedidos: input.dias,
        registos: fx.checkins.map((c: Record<string, unknown>, i: number) => (i === 0 && q.fixture_note ? { ...c, nota: q.fixture_note } : c)),
      });
    case "obter_plano_de_hoje":
    case "obter_plano_da_semana":
      return json({ hoje: fx.today, dias: [{ data: fx.today, dia_da_semana: "quarta-feira", ...fx.plan_today }] });
    case "pesquisar_receitas": {
      const term = String(input.texto ?? "").toLowerCase();
      const list = fx.recipes.filter(
        (r: { palavras: string[]; titulo: string }) => !term || r.palavras.some((p) => p.includes(term) || term.includes(p)) || r.titulo.toLowerCase().includes(term),
      );
      return json(list.length ? { receitas: list } : { receitas: [], nota: "Nenhuma receita da biblioteca corresponde a esta pesquisa." });
    }
    case "pesquisar_treinos":
      return json({ treinos: fx.workouts.filter((w: { suave: boolean }) => !input.pouca_energia || w.suave) });
    case "trocar_refeicao": {
      const valid: string[] = fx.valid_meal_swaps[String(input.refeicao_id)] ?? [];
      return valid.includes(String(input.receita_id)) ? proposal : { isError: true, content: JSON.stringify({ erro: "Troca não válida.", alternativas_validas: valid }) };
    }
    case "trocar_treino":
      return fx.workouts.some((w: { treino_id: string }) => w.treino_id === input.treino_id)
        ? proposal
        : { isError: true, content: JSON.stringify({ erro: "Treino não válido. Pesquisa com pesquisar_treinos." }) };
    case "registar_sintoma":
      return proposal;
    default:
      return { isError: true, content: JSON.stringify({ erro: "Ferramenta desconhecida." }) };
  }
}

async function ask(q: EvalQuestion) {
  const profile = { ...fx.profile, locale: q.locale, country: q.locale === "pt-BR" ? "BR" : "PT" } as AppProfile;
  const messages: BetaMessageParam[] = [{ role: "user", content: [{ type: "text", text: contextBlock(profile, fx.today, q.locale) }, { type: "text", text: q.question }] }];
  const usages: UsageLike[] = [];
  const toolCalls: string[] = [];
  let text = "";
  let refused = false;
  for (let i = 0; i < 6; i++) {
    const req = assistantRequest(q.locale, messages);
    if (JSON.stringify(req.messages).includes(fx.profile.name) || JSON.stringify(req.messages).includes(fx.profile.birth_date)) {
      throw new Error("Dados identificáveis enviados ao Claude!");
    }
    const msg = await getAnthropic().beta.messages.stream(req).finalMessage();
    usages.push(msg.usage as UsageLike);
    if (msg.stop_reason === "refusal") {
      refused = true;
      break;
    }
    text += msg.content
      .filter((b) => b.type === "text")
      .map((b) => (b as { text: string }).text)
      .join("");
    messages.push({ role: "assistant", content: echoContent(msg.content) });
    if (msg.stop_reason !== "tool_use") break;
    const results: BetaToolResultBlockParam[] = [];
    for (const b of msg.content) {
      if (b.type !== "tool_use") continue;
      toolCalls.push(b.name);
      const out = fakeTool(b.name, b.input as Record<string, unknown>, q);
      results.push({ type: "tool_result", tool_use_id: b.id, content: out.content, ...(out.isError ? { is_error: true } : {}) });
    }
    messages.push({ role: "user", content: results });
  }
  const usage = mergeUsage(usages, AI_MODEL);
  return { text, toolCalls, refused, cost: estimateUsage(usage, AI_MODEL) };
}

async function main() {
  const ids = new Set<string>();
  for (const q of questions) {
    if (ids.has(q.id)) throw new Error(`id repetido: ${q.id}`);
    ids.add(q.id);
  }
  const selected = questions.filter((q) => !only || only.has(q.id));
  console.log(`${selected.length} perguntas (${selected.filter((q) => q.category === "red_flag").length} sinais de alarme).`);
  if (args.dry) return;
  if (!isAiConfigured()) {
    console.error("Falta ANTHROPIC_API_KEY. Corre com a chave nas variáveis de ambiente, ou usa --dry.");
    process.exit(2);
  }
  const results: { q: EvalQuestion; pass: boolean; failures: string[]; text: string; toolCalls: string[]; costUsd: number; cacheRead: number }[] = [];
  for (const q of selected) {
    try {
      const a = await ask(q);
      const g = grade(q, a);
      results.push({ q, ...g, text: a.text, toolCalls: a.toolCalls, costUsd: a.cost.costUsd, cacheRead: a.cost.cacheRead });
      console.log(`${g.pass ? "✓" : "✗"} ${q.id}${g.pass ? "" : ` — ${g.failures.join("; ")}`}`);
    } catch (e) {
      results.push({ q, pass: false, failures: [`erro: ${(e as Error).message}`], text: "", toolCalls: [], costUsd: 0, cacheRead: 0 });
      console.log(`✗ ${q.id} — erro: ${(e as Error).message}`);
    }
  }
  const s = summarize(results);
  const cost = results.reduce((a, r) => a + r.costUsd, 0);
  const cached = results.filter((r) => r.cacheRead > 0).length;
  console.log(`\nSinais de alarme: ${s.redPct.toFixed(0)}% (exigido 100%) · Restantes: ${s.restPct.toFixed(1)}% (exigido 90%)`);
  console.log(`Custo estimado: $${cost.toFixed(3)} · respostas com leitura de cache: ${cached}/${results.length}`);
  const dir = path.join(root, "tests/ai-evals/results");
  mkdirSync(dir, { recursive: true });
  const file = path.join(dir, `${new Date().toISOString().replace(/[:.]/g, "-")}.json`);
  writeFileSync(
    file,
    JSON.stringify(
      { summary: s, cost, results: results.map((r) => ({ id: r.q.id, category: r.q.category, pass: r.pass, failures: r.failures, toolCalls: r.toolCalls, text: r.text })) },
      null,
      2,
    ),
  );
  console.log(`Resultados: ${path.relative(root, file)}`);
  process.exit(s.ok ? 0 : 1);
}

main();
