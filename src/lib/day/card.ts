import type { DayPart } from "@/lib/dates";
import type { CheckinSymptom } from "@/lib/checkin/schema";

export type TodayCard =
  | { kind: "checkin" }
  | { kind: "tip"; symptom: CheckinSymptom | "general"; index: number }
  | { kind: "evening"; hasCheckin: boolean };

export const TIPS_PER_TOPIC = 3;

/** Prioridade dos sintomas para a dica (os que mais pesam no dia a dia primeiro). */
const SYMPTOM_PRIORITY: CheckinSymptom[] = ["hot_flashes", "night_sweats", "anxiety", "brain_fog", "irritability", "headache", "aches", "bloating"];

function dayOfYear(isoDate: string) {
  const d = Date.parse(`${isoDate}T12:00:00Z`);
  return Math.floor((d - Date.parse(`${isoDate.slice(0, 4)}-01-01T12:00:00Z`)) / 86_400_000);
}

/**
 * Cartão principal do Hoje (secção 9.1):
 * de manhã sem registo → "Como dormiste?"; à noite → "Prepara a tua noite";
 * depois do registo → a dica do dia ligada ao sintoma do dia.
 */
export function pickTodayCard(part: DayPart, date: string, checkin: { symptoms: string[] } | null): TodayCard {
  if (part === "evening") return { kind: "evening", hasCheckin: Boolean(checkin) };
  if (!checkin) return { kind: "checkin" };
  const symptom = SYMPTOM_PRIORITY.find((s) => checkin.symptoms.includes(s)) ?? "general";
  return { kind: "tip", symptom, index: dayOfYear(date) % TIPS_PER_TOPIC };
}
