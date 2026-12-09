/**
 * Minimização de dados (secção 5.1.2): o Claude recebe só o necessário para ajudar.
 * NUNCA nome, email, data de nascimento exata, morada, telefone ou outros identificadores.
 */

export interface MinimalProfileInput {
  birth_date: string | null;
  country: "PT" | "BR" | null;
  phase: string | null;
  hrt: string | null;
  goal: string | null;
  main_symptom: string | null;
  symptoms: string[];
  restrictions: string[];
  foods_to_avoid: string[];
  limitations: string[];
  cooking_time: string | null;
  strength_experience: string | null;
  activity_level: string | null;
}

export interface MinimalProfile {
  faixa_etaria: string | null;
  regiao: "PT" | "BR";
  fase: string | null;
  ths: string | null;
  objetivo: string | null;
  sintoma_principal: string | null;
  sintomas: string[];
  restricoes: string[];
  alimentos_a_evitar: string[];
  limitacoes: string[];
  tempo_para_cozinhar: string | null;
  experiencia_de_forca: string | null;
  nivel_de_atividade: string | null;
}

/** Faixa etária de 5 em 5 anos ("45-49"), nunca a data. */
export function ageBand(birthDate: string | null, today = new Date()): string | null {
  if (!birthDate) return null;
  const b = new Date(`${birthDate}T12:00:00Z`);
  if (Number.isNaN(b.getTime())) return null;
  let age = today.getUTCFullYear() - b.getUTCFullYear();
  const m = today.getUTCMonth() - b.getUTCMonth();
  if (m < 0 || (m === 0 && today.getUTCDate() < b.getUTCDate())) age--;
  if (age < 18) return null;
  const low = Math.floor(age / 5) * 5;
  return `${low}-${low + 4}`;
}

export function minimizeProfile(p: MinimalProfileInput, today = new Date()): MinimalProfile {
  return {
    faixa_etaria: ageBand(p.birth_date, today),
    regiao: p.country === "BR" ? "BR" : "PT",
    fase: p.phase,
    ths: p.hrt,
    objetivo: p.goal,
    sintoma_principal: p.main_symptom,
    sintomas: p.symptoms ?? [],
    restricoes: p.restrictions ?? [],
    alimentos_a_evitar: (p.foods_to_avoid ?? []).slice(0, 30),
    limitacoes: p.limitations ?? [],
    tempo_para_cozinhar: p.cooking_time,
    experiencia_de_forca: p.strength_experience,
    nivel_de_atividade: p.activity_level,
  };
}

/** Chaves que nunca podem aparecer num pedido ao Claude (verificado nos testes). */
export const FORBIDDEN_AI_KEYS = ["name", "nome", "email", "birth_date", "data_nascimento", "phone", "telefone", "address", "morada", "stripe_customer_id"];
