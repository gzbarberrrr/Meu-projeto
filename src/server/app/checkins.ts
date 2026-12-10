"use server";

import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth/session";
import { checkinSchema, toRow, type CheckinInput } from "@/lib/checkin/schema";
import { detectRedFlags, type RedFlag } from "@/lib/health/red-flags";
import { addDays } from "@/lib/dates";
import { awardAchievements } from "@/server/achievements";
import { getAppProfile, profileToday } from "./profile";

export type SaveCheckinResult = { ok: true; date: string; redFlags: RedFlag[] } | { ok: false; error: "invalid" | "future" | "auth" | "server" };

/** Grava (ou corrige) o registo de um dia. Aceita dias anteriores (fila offline), nunca o futuro. */
export async function saveCheckin(input: CheckinInput): Promise<SaveCheckinResult> {
  const parsed = checkinSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "invalid" };
  const { user } = await getCurrentUser();
  if (!user) return { ok: false, error: "auth" };
  const profile = await getAppProfile();
  const today = profileToday(profile);
  const c = parsed.data;
  if (c.date > today) return { ok: false, error: "future" };
  if (c.date < addDays(today, -60)) return { ok: false, error: "invalid" };

  const supabase = await createClient();
  const { error } = await supabase.from("checkins").upsert(toRow(user.id, c), { onConflict: "user_id,date" });
  if (error) return { ok: false, error: "server" };

  const { data: recent } = await supabase
    .from("checkins")
    .select("mood")
    .eq("user_id", user.id)
    .gte("date", addDays(c.date, -13))
    .lte("date", c.date)
    .order("date", { ascending: false });
  const redFlags = detectRedFlags({
    phase: profile?.phase,
    periodToday: c.periodToday,
    note: c.note,
    recentMoods: (recent ?? []).map((r) => r.mood as string | null),
  });
  await awardAchievements(user.id, today);
  return { ok: true, date: c.date, redFlags };
}

/** Água: soma (ou retira) copos de 250 ml ao dia de hoje. */
export async function addWater(deltaMl: number): Promise<{ ok: boolean; ml?: number }> {
  if (![250, -250].includes(deltaMl)) return { ok: false };
  const { user } = await getCurrentUser();
  if (!user) return { ok: false };
  const profile = await getAppProfile();
  const date = profileToday(profile);
  const supabase = await createClient();
  const { data: row } = await supabase.from("water_logs").select("ml").eq("user_id", user.id).eq("date", date).maybeSingle();
  const ml = Math.max(0, Math.min(10000, (row?.ml ?? 0) + deltaMl));
  const { error } = await supabase
    .from("water_logs")
    .upsert({ user_id: user.id, date, ml, updated_at: new Date().toISOString() }, { onConflict: "user_id,date" });
  return error ? { ok: false } : { ok: true, ml };
}

/** Marcar uma refeição do plano como feita (ou desfazer). */
export async function setMealDone(mealPlanId: number, done: boolean): Promise<{ ok: boolean }> {
  const { user } = await getCurrentUser();
  if (!user || !Number.isInteger(mealPlanId)) return { ok: false };
  const supabase = await createClient();
  const { error } = await supabase
    .from("meal_plans")
    .update({ done, done_at: done ? new Date().toISOString() : null })
    .eq("id", mealPlanId)
    .eq("user_id", user.id);
  if (!error && done) await awardAchievements(user.id, profileToday(await getAppProfile()));
  return { ok: !error };
}

/** Marcar um treino do plano como feito (ou desfazer). */
export async function setWorkoutDone(workoutPlanId: number, done: boolean): Promise<{ ok: boolean }> {
  const { user } = await getCurrentUser();
  if (!user || !Number.isInteger(workoutPlanId)) return { ok: false };
  const supabase = await createClient();
  const { error } = await supabase.from("workout_plans").update({ done }).eq("id", workoutPlanId).eq("user_id", user.id);
  if (!error && done) await awardAchievements(user.id, profileToday(await getAppProfile()));
  return { ok: !error };
}
