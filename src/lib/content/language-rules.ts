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

export function findForbiddenPhrases(text: string): string[] {
  return FORBIDDEN_PHRASES.filter((p) => containsWord(text, p));
}

export function findEnglishWords(text: string): string[] {
  return ENGLISH_WORDS.filter((w) => containsWord(text, w));
}
