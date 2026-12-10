/**
 * Regras de linguagem da secção 3. Usadas nos testes e, mais tarde, para validar
 * textos gerados (relatório semanal, assistente) e conteúdos do /admin.
 */

/** Expressões proibidas (culpa, vergonha, promessas de "derreter" o corpo). */
export const FORBIDDEN_PHRASES = [
  "queimar gordura",
  "queima de gordura",
  "corpo de verão",
  "secar",
  "derreter",
  "pernas finas",
  "antes e depois",
  "fat burner",
  "leg slimmer",
  "hiit extremo",
  "estás a falhar",
  "você está falhando",
];

/** Palavras em inglês que não podem aparecer na interface. */
export const ENGLISH_WORDS = [
  "workout",
  "check-in",
  "checkin",
  "streak",
  "meal plan",
  "dashboard",
  "login",
  "logout",
  "sign in",
  "sign up",
  "password",
  "email address",
  "settings",
  "loading",
  "submit",
  "cancel",
  "premium",
  "upgrade",
  "feedback",
  "onboarding",
  "tracker",
  "fitness",
  "coach",
  "goal",
  "night owl",
  "share",
  "next",
  "back",
  "skip",
  "home",
  "browser",
  // Comida e treino (receitas e treinos importados).
  "bowl",
  "wrap",
  "smoothie",
  "detox",
  "snack",
  "brunch",
  "toast",
  "overnight oats",
  "pancake",
  "burger",
  "fit",
  "slim",
  "burn",
  "fat",
];

function normalize(text: string) {
  return text.toLowerCase().normalize("NFC");
}

function containsWord(text: string, word: string) {
  const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(^|[^\\p{L}])${escaped}($|[^\\p{L}])`, "u").test(normalize(text));
}

/** As mesmas regras nos outros idiomas da app. */
export const FORBIDDEN_BY_LANGUAGE: Record<"en" | "fr" | "it" | "es", string[]> = {
  en: ["burn fat", "fat burning", "summer body", "bikini body", "melt away", "slim legs", "before and after", "shred", "you're failing", "you are failing"],
  fr: ["brûler les graisses", "brûle-graisse", "corps d'été", "sécher", "faire fondre", "jambes fines", "avant et après", "avant/après", "vous échouez"],
  it: ["bruciare i grassi", "brucia grassi", "prova costume", "corpo da spiaggia", "sciogliere il grasso", "gambe snelle", "prima e dopo", "stai fallendo"],
  es: ["quemar grasa", "quema grasa", "cuerpo de verano", "operación bikini", "derretir", "piernas finas", "antes y después", "estás fallando"],
};

export function findForbiddenPhrases(text: string, language?: keyof typeof FORBIDDEN_BY_LANGUAGE): string[] {
  const list = language ? [...FORBIDDEN_PHRASES, ...FORBIDDEN_BY_LANGUAGE[language]] : FORBIDDEN_PHRASES;
  return list.filter((p) => containsWord(text, p));
}

export function findEnglishWords(text: string): string[] {
  return ENGLISH_WORDS.filter((w) => containsWord(text, w));
}
