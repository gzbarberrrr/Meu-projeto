import "server-only";
import Anthropic from "@anthropic-ai/sdk";

/**
 * O ÚNICO cliente do Claude (secção 5.1.1). Só no servidor: a chave vem de ANTHROPIC_API_KEY
 * e nunca chega ao navegador. O SDK já repete os pedidos quando faz sentido (erros de ligação,
 * 429, 5xx), por isso não há outro ciclo de repetição no nosso código.
 */
let client: Anthropic | null = null;

export function isAiConfigured(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY);
}

export function getAnthropic(): Anthropic {
  if (client) return client;
  if (!isAiConfigured()) throw new Error("ANTHROPIC_API_KEY em falta");
  client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY, maxRetries: 2, timeout: 120_000 });
  return client;
}

/** Só para os testes: substitui o cliente por uma simulação. */
export function setAnthropicForTests(fake: Anthropic | null) {
  client = fake;
}

export type AiErrorKind = "rate_limited" | "overloaded" | "connection" | "auth" | "bad_request" | "server" | "unknown";

/** Classifica os erros tipados do SDK (nunca pelo texto da mensagem). */
export function aiErrorKind(error: unknown): AiErrorKind {
  if (error instanceof Anthropic.RateLimitError) return "rate_limited";
  if (error instanceof Anthropic.APIConnectionError) return "connection"; // inclui APIConnectionTimeoutError
  if (error instanceof Anthropic.AuthenticationError || error instanceof Anthropic.PermissionDeniedError) return "auth";
  if (error instanceof Anthropic.BadRequestError || error instanceof Anthropic.UnprocessableEntityError) return "bad_request";
  if (error instanceof Anthropic.InternalServerError) return error.status === 529 ? "overloaded" : "server";
  if (error instanceof Anthropic.APIError) return "server";
  return "unknown";
}

/** Regista o erro sem dados pessoais (só o tipo e o estado HTTP). */
export function logAiError(feature: string, error: unknown) {
  const status = error instanceof Anthropic.APIError ? error.status : undefined;
  console.error(`[ia:${feature}] ${aiErrorKind(error)}${status ? ` (${status})` : ""}`);
}
