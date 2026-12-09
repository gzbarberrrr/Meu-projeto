/** Estimativa do custo de cada chamada ao Claude (para a tabela ai_usage e para o teto mensal). */

/** Preços por milhão de tokens (USD). Os lotes (Batches API) custam metade. */
export const AI_PRICING: Record<string, { input: number; output: number; cacheRead: number; cacheWrite: number }> = {
  "claude-opus-5-5": { input: 4, output: 20, cacheRead: 0.2, cacheWrite: 5 },
  // Modelos que o recurso do servidor pode usar depois de uma recusa.
  "claude-opus-5": { input: 5, output: 25, cacheRead: 0.5, cacheWrite: 6.25 },
  "claude-opus-4-8": { input: 5, output: 25, cacheRead: 0.5, cacheWrite: 6.25 },
};

export interface UsageLike {
  input_tokens: number;
  output_tokens: number;
  cache_read_input_tokens?: number | null;
  cache_creation_input_tokens?: number | null;
  iterations?: ({ type: string; model?: string | null } & Partial<UsageLike>)[] | null;
}

export interface UsageTotals {
  input: number;
  output: number;
  cacheRead: number;
  cacheWrite: number;
  costUsd: number;
}

function priceOf(model: string | null | undefined, fallbackModel: string) {
  return AI_PRICING[model ?? ""] ?? AI_PRICING[fallbackModel] ?? AI_PRICING["claude-opus-5-5"];
}

function one(u: Partial<UsageLike>, model: string | null | undefined, fallbackModel: string, batch: boolean): UsageTotals {
  const p = priceOf(model, fallbackModel);
  const input = u.input_tokens ?? 0;
  const output = u.output_tokens ?? 0;
  const cacheRead = u.cache_read_input_tokens ?? 0;
  const cacheWrite = u.cache_creation_input_tokens ?? 0;
  const costUsd = ((input * p.input + output * p.output + cacheRead * p.cacheRead + cacheWrite * p.cacheWrite) / 1_000_000) * (batch ? 0.5 : 1);
  return { input, output, cacheRead, cacheWrite, costUsd };
}

/**
 * Soma o custo de uma resposta. Com recurso do servidor (`usage.iterations`), cada tentativa
 * é cobrada ao preço do modelo que a fez; sem iterações, a resposta toda é do modelo pedido.
 */
export function estimateUsage(usage: UsageLike, model: string, opts: { batch?: boolean } = {}): UsageTotals {
  const iterations = (usage.iterations ?? []).filter((it) => it.type === "message" || it.type === "fallback_message");
  if (!iterations.length) return one(usage, model, model, opts.batch ?? false);
  return iterations
    .map((it) => one(it, it.model, model, opts.batch ?? false))
    .reduce((a, b) => ({
      input: a.input + b.input,
      output: a.output + b.output,
      cacheRead: a.cacheRead + b.cacheRead,
      cacheWrite: a.cacheWrite + b.cacheWrite,
      costUsd: a.costUsd + b.costUsd,
    }));
}

/**
 * Junta o uso de várias respostas (um ciclo com ferramentas faz vários pedidos) num só registo,
 * mantendo o preço certo de cada tentativa.
 */
export function mergeUsage(usages: UsageLike[], model: string): UsageLike {
  const iterations = usages.flatMap((u) => {
    const its = (u.iterations ?? []).filter((it) => it.type === "message" || it.type === "fallback_message");
    return its.length
      ? its
      : [{ type: "message", model, input_tokens: u.input_tokens, output_tokens: u.output_tokens, cache_read_input_tokens: u.cache_read_input_tokens, cache_creation_input_tokens: u.cache_creation_input_tokens }];
  });
  const sum = (k: "input_tokens" | "output_tokens" | "cache_read_input_tokens" | "cache_creation_input_tokens") =>
    iterations.reduce((a, it) => a + (Number(it[k]) || 0), 0);
  return {
    input_tokens: sum("input_tokens"),
    output_tokens: sum("output_tokens"),
    cache_read_input_tokens: sum("cache_read_input_tokens"),
    cache_creation_input_tokens: sum("cache_creation_input_tokens"),
    iterations,
  };
}
