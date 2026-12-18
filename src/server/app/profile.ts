import "server-only";
import type { Locale } from "@/i18n/routing";
import type { SupabaseClient } from "@supabase/supabase-js";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth/session";
import { todayIn } from "@/lib/dates";
import type { ActivityLevel, Goal } from "@/config/nutrition-rules";

export interface Reminder {
  on: boolean;
  time: string;
}
export type ReminderKey = "checkin" | "water" | "workout" | "bedtime" | "dinner" | "weekly_report";
export type Reminders = Partial<Record<ReminderKey, Reminder>>;

export interface AppProfile {
  id: string;
  name: string | null;
  birth_date: string | null;
  country: "PT" | "BR" | null;
  locale: Locale;
  timezone: string;
  phase: string | null;
  hrt: string | null;
  goal: Goal | null;
  height_cm: number | null;
  limitations: string[];
  restrictions: string[];
  foods_to_avoid: string[];
  main_symptom: string | null;
  symptoms: string[];
  cooking_time: string | null;
  activity_level: ActivityLevel | null;
  strength_experience: string | null;
  hide_calories: boolean;
  hide_weight: boolean;
  /** Pessoas para quem cozinha ao almoço e ao jantar (1–8). */
  household_size: number;
  ai_enabled: boolean;
  reminders: Reminders;
  weekly_email: boolean;
  onboarding_completed_at: string | null;
  created_at: string;
}

const COLUMNS =
  "id, name, birth_date, country, locale, timezone, phase, hrt, goal, height_cm, limitations, restrictions, foods_to_avoid, main_symptom, symptoms, cooking_time, activity_level, strength_experience, hide_calories, hide_weight, household_size, ai_enabled, reminders, weekly_email, onboarding_completed_at, created_at";

/** Perfil completo da utilizadora com sessão (uma consulta por pedido). */
export const getAppProfile = cache(async (): Promise<AppProfile | null> => {
  const { user } = await getCurrentUser();
  if (!user) return null;
  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select(COLUMNS).eq("id", user.id).maybeSingle<AppProfile>();
  return data;
});

export function profileToday(profile: Pick<AppProfile, "timezone"> | null) {
  return todayIn(profile?.timezone || "Europe/Lisbon");
}

export interface DailyTargetsRow {
  start_date: string;
  kcal: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  fiber_g: number;
  calcium_mg: number;
  water_ml: number;
  steps: number;
  rules_version: string;
}

/**
 * Metas em vigor nesta data (a mais recente que já começou). ÚNICA leitura de daily_targets:
 * os ecrãs usam-na pela sessão dela; o motor de planos, pelo cliente do servidor.
 */
export async function readTargets(db: SupabaseClient, userId: string, date: string): Promise<DailyTargetsRow | null> {
  const { data } = await db
    .from("daily_targets")
    .select("start_date, kcal, protein_g, carbs_g, fat_g, fiber_g, calcium_mg, water_ml, steps, rules_version")
    .eq("user_id", userId)
    .lte("start_date", date)
    .order("start_date", { ascending: false })
    .limit(1)
    .maybeSingle<DailyTargetsRow>();
  return data;
}

/** Histórico das metas de proteína (para as conquistas: a meta que valia em cada dia). */
export async function readProteinTargetHistory(db: SupabaseClient, userId: string): Promise<{ start_date: string; protein_g: number }[]> {
  const { data } = await db.from("daily_targets").select("start_date, protein_g").eq("user_id", userId).order("start_date", { ascending: true });
  return (data ?? []) as { start_date: string; protein_g: number }[];
}

/** Fonte única das metas para todos os ecrãs. */
export const getTargetsFor = cache(async (userId: string, date: string): Promise<DailyTargetsRow | null> =>
  readTargets(await createClient(), userId, date),
);
