import { z } from "zod";
import { isIsoDate } from "@/lib/dates";

/** Sintomas do registo diário (secção 9.2). */
export const CHECKIN_SYMPTOMS = [
  "hot_flashes",
  "night_sweats",
  "brain_fog",
  "anxiety",
  "irritability",
  "aches",
  "bloating",
  "headache",
] as const;
export type CheckinSymptom = (typeof CHECKIN_SYMPTOMS)[number];

export const MOODS = ["very_low", "low", "okay", "good", "great"] as const;
export type Mood = (typeof MOODS)[number];
export const MOOD_EMOJI: Record<Mood, string> = { very_low: "😞", low: "😕", okay: "😐", good: "🙂", great: "😄" };

export const checkinSchema = z
  .object({
    date: z.string().refine(isIsoDate, "date"),
    sleep: z.number().int().min(1).max(5),
    energy: z.number().int().min(1).max(5),
    mood: z.enum(MOODS),
    symptoms: z.array(z.enum(CHECKIN_SYMPTOMS)).max(CHECKIN_SYMPTOMS.length),
    hotFlashesCount: z.number().int().min(0).max(50).nullable().optional(),
    periodToday: z.boolean().nullable().optional(),
    hrtTaken: z.boolean().nullable().optional(),
    supplementsTaken: z.boolean().nullable().optional(),
    alcohol: z.boolean().nullable().optional(),
    caffeine: z.boolean().nullable().optional(),
    note: z.string().max(2000).nullable().optional(),
  })
  .transform((c) => ({
    ...c,
    symptoms: [...new Set(c.symptoms)],
    // Sem afrontamentos, não há contagem.
    hotFlashesCount: c.symptoms.includes("hot_flashes") ? (c.hotFlashesCount ?? null) : null,
    note: c.note?.trim() ? c.note.trim() : null,
  }));

export type CheckinInput = z.input<typeof checkinSchema>;
export type Checkin = z.output<typeof checkinSchema>;

/** Linha da base de dados ↔ objeto da app. */
export function toRow(userId: string, c: Checkin) {
  return {
    user_id: userId,
    date: c.date,
    sleep: c.sleep,
    energy: c.energy,
    mood: c.mood,
    symptoms: c.symptoms,
    hot_flashes_count: c.hotFlashesCount,
    period_today: c.periodToday ?? null,
    hrt_taken: c.hrtTaken ?? null,
    supplements_taken: c.supplementsTaken ?? null,
    alcohol: c.alcohol ?? null,
    caffeine: c.caffeine ?? null,
    note: c.note,
  };
}

export interface CheckinRow {
  date: string;
  sleep: number | null;
  energy: number | null;
  mood: Mood | null;
  symptoms: string[];
  hot_flashes_count: number | null;
  period_today: boolean | null;
  hrt_taken: boolean | null;
  supplements_taken: boolean | null;
  alcohol: boolean | null;
  caffeine: boolean | null;
  note: string | null;
}

export function fromRow(r: CheckinRow): Checkin {
  return {
    date: r.date,
    sleep: r.sleep ?? 3,
    energy: r.energy ?? 3,
    mood: r.mood ?? "okay",
    symptoms: (r.symptoms ?? []).filter((s): s is CheckinSymptom => (CHECKIN_SYMPTOMS as readonly string[]).includes(s)),
    hotFlashesCount: r.hot_flashes_count,
    periodToday: r.period_today,
    hrtTaken: r.hrt_taken,
    supplementsTaken: r.supplements_taken,
    alcohol: r.alcohol,
    caffeine: r.caffeine,
    note: r.note,
  };
}

/** Pergunta sobre sangramento conforme a fase (secção 9.2 e bandeiras vermelhas da secção 11). */
export function askPeriodFor(phase: string | null | undefined): "period" | "bleeding" | false {
  if (phase === "menopause" || phase === "postmenopause") return "bleeding";
  if (phase === "surgical_or_treatment") return false;
  return "period";
}
