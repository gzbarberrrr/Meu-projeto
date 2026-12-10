import type { Locale } from "@/i18n/routing";

/**
 * Dados de apresentação. Nada aqui é inventado: enquanto um campo estiver vazio,
 * a secção correspondente não aparece (ex.: sem nutricionista configurada, não há
 * "Validado por…"; sem testemunhos reais, não há secção de testemunhos).
 */
export interface Nutritionist {
  name: string;
  credential: string; // ex.: "Nutricionista, cédula profissional n.º 0000N"
  photoUrl?: string;
  quote?: Partial<Record<Locale, string>>;
  story?: Partial<Record<Locale, string>>;
}

/** Sufixo de cada idioma nas variáveis de ambiente (ex.: NUTRITIONIST_STORY_EN). */
const ENV_SUFFIX: Record<Locale, string> = { "pt-PT": "PT", "pt-BR": "BR", en: "EN", fr: "FR", it: "IT", es: "ES" };

function fromEnv(prefix: string): Partial<Record<Locale, string>> | undefined {
  const out: Partial<Record<Locale, string>> = {};
  for (const [locale, suffix] of Object.entries(ENV_SUFFIX) as [Locale, string][]) {
    const value = process.env[`${prefix}_${suffix}`]?.trim();
    if (value) out[locale] = value;
  }
  return Object.keys(out).length ? out : undefined;
}

export function getNutritionist(): Nutritionist | null {
  const name = process.env.NUTRITIONIST_NAME?.trim();
  const credential = process.env.NUTRITIONIST_CREDENTIAL?.trim();
  if (!name || !credential) return null;
  return {
    name,
    credential,
    photoUrl: process.env.NUTRITIONIST_PHOTO_URL?.trim() || undefined,
    quote: fromEnv("NUTRITIONIST_QUOTE"),
    story: fromEnv("NUTRITIONIST_STORY"),
  };
}

export interface Testimonial {
  /** Primeiro nome e idade, com autorização escrita da própria. */
  author: string;
  age: number;
  /** Só aparece nos idiomas em que existe texto. */
  text: Partial<Record<Locale, string>>;
  consentRecordedAt: string;
}

/** Só testemunhos reais, com autorização registada. Vazio = secção escondida. */
export const testimonials: Testimonial[] = [];
