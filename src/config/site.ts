/**
 * Dados de apresentação. Nada aqui é inventado: enquanto um campo estiver vazio,
 * a secção correspondente não aparece (ex.: sem nutricionista configurada, não há
 * "Validado por…"; sem testemunhos reais, não há secção de testemunhos).
 */
export interface Nutritionist {
  name: string;
  credential: string; // ex.: "Nutricionista, cédula profissional n.º 0000N"
  photoUrl?: string;
  quote?: { "pt-PT": string; "pt-BR": string };
  story?: { "pt-PT": string; "pt-BR": string };
}

export function getNutritionist(): Nutritionist | null {
  const name = process.env.NUTRITIONIST_NAME?.trim();
  const credential = process.env.NUTRITIONIST_CREDENTIAL?.trim();
  if (!name || !credential) return null;
  const quotePT = process.env.NUTRITIONIST_QUOTE_PT?.trim();
  const quoteBR = process.env.NUTRITIONIST_QUOTE_BR?.trim();
  const storyPT = process.env.NUTRITIONIST_STORY_PT?.trim();
  const storyBR = process.env.NUTRITIONIST_STORY_BR?.trim();
  return {
    name,
    credential,
    photoUrl: process.env.NUTRITIONIST_PHOTO_URL?.trim() || undefined,
    quote: quotePT && quoteBR ? { "pt-PT": quotePT, "pt-BR": quoteBR } : undefined,
    story: storyPT && storyBR ? { "pt-PT": storyPT, "pt-BR": storyBR } : undefined,
  };
}

export interface Testimonial {
  /** Primeiro nome e idade, com autorização escrita da própria. */
  author: string;
  age: number;
  text: { "pt-PT": string; "pt-BR": string };
  consentRecordedAt: string;
}

/** Só testemunhos reais, com autorização registada. Vazio = secção escondida. */
export const testimonials: Testimonial[] = [];
