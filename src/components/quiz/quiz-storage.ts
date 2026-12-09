import type { QuizAnswers } from "@/lib/quiz/definition";

/** Respostas guardadas no aparelho, para não se perderem se ela sair a meio. */
export const QUIZ_KEY = "np-quiz-v1";
export const RESULT_KEY = "np-quiz-result-v1";

export interface StoredQuiz {
  id: string;
  stepIndex: number;
  answers: QuizAnswers;
}

export interface StoredResult {
  id: string;
  name: string;
  answers: QuizAnswers;
}

export function loadJson<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export function saveJson(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // sem armazenamento disponível: o quiz continua, só não fica guardado
  }
}

export function removeKey(key: string) {
  try {
    localStorage.removeItem(key);
  } catch {
    // ignorar
  }
}
