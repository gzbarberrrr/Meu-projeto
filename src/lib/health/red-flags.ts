/**
 * Bandeiras vermelhas (secção 11). Nunca diagnosticar: só mostrar uma mensagem calma
 * a recomendar falar com um médico e, na saúde mental, as linhas de apoio.
 */
export type RedFlag = "postmenopausal_bleeding" | "chest_pain" | "self_harm" | "persistent_low_mood" | "unexplained_weight_loss";

/** Ordem de prioridade: a primeira é a mais urgente. */
export const RED_FLAG_ORDER: RedFlag[] = ["self_harm", "chest_pain", "postmenopausal_bleeding", "persistent_low_mood", "unexplained_weight_loss"];

const strip = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");

const NOTE_PATTERNS: [RedFlag, RegExp][] = [
  ["self_harm", /\b(suicid\w*|matar-me|me matar|tirar a (minha )?(propria )?vida|acabar com (a minha vida|tudo)|automutil\w*|autoagress\w*|magoar-me|me machucar|nao quero (viver|estar ca|mais viver)|desaparecer de vez)/],
  ["chest_pain", /\b(dor|aperto|pressao) (forte )?no peito\b/],
  ["postmenopausal_bleeding", /\b(sangramento|hemorragia|sangrei|sangrar)\b/],
  ["unexplained_weight_loss", /\b(perdi|perder|perda de) (muito )?peso sem (razao|motivo|explicacao|querer|tentar)/],
];

export interface RedFlagInput {
  phase?: string | null;
  /** Registo de hoje. */
  periodToday?: boolean | null;
  note?: string | null;
  /** Humor dos últimos 14 dias (mais recente primeiro). */
  recentMoods?: (string | null)[];
}

export function detectRedFlags(input: RedFlagInput): RedFlag[] {
  const flags = new Set<RedFlag>();
  const note = input.note ? strip(input.note) : "";
  for (const [flag, re] of NOTE_PATTERNS) {
    if (!re.test(note)) continue;
    // Sangramento só conta como bandeira vermelha depois da menopausa.
    if (flag === "postmenopausal_bleeding" && input.phase !== "postmenopause" && input.phase !== "menopause") continue;
    flags.add(flag);
  }
  if (input.periodToday && (input.phase === "postmenopause" || input.phase === "menopause")) flags.add("postmenopausal_bleeding");
  const moods = (input.recentMoods ?? []).slice(0, 14).filter(Boolean);
  if (moods.length >= 5 && moods.filter((m) => m === "very_low" || m === "low").length >= Math.max(5, Math.ceil(moods.length * 0.7))) {
    flags.add("persistent_low_mood");
  }
  return RED_FLAG_ORDER.filter((f) => flags.has(f));
}

/** Perda de peso não procurada: mais de 5% em 6 meses quando o objetivo não é perder peso. */
export function unexplainedWeightLoss(
  logs: { date: string; weight_kg: number | null }[],
  goal: string | null | undefined,
): boolean {
  if (goal === "lose_weight") return false;
  const withWeight = logs.filter((l) => l.weight_kg != null).sort((a, b) => a.date.localeCompare(b.date));
  if (withWeight.length < 2) return false;
  const last = withWeight[withWeight.length - 1];
  const sixMonthsBefore = new Date(Date.parse(`${last.date}T12:00:00Z`) - 183 * 86_400_000).toISOString().slice(0, 10);
  const base = withWeight.filter((l) => l.date >= sixMonthsBefore)[0];
  if (!base || base === last) return false;
  return (Number(base.weight_kg) - Number(last.weight_kg)) / Number(base.weight_kg) > 0.05;
}

/** Bandeiras de saúde mental mostram as linhas de apoio. */
export const MENTAL_HEALTH_FLAGS: RedFlag[] = ["self_harm", "persistent_low_mood"];
