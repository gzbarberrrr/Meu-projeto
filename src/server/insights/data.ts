import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { addDays } from "@/lib/dates";
import type { InsightDay } from "@/lib/insights/correlations";

/** Registos e treinos feitos, dia a dia, para as ligações descobertas e o relatório semanal. */
export async function loadInsightDays(db: SupabaseClient, userId: string, from: string, to: string): Promise<InsightDay[]> {
  const [{ data: checkins }, { data: workouts }] = await Promise.all([
    db
      .from("checkins")
      .select("date, sleep, energy, mood, symptoms, hot_flashes_count, alcohol, caffeine")
      .eq("user_id", userId)
      .gte("date", from)
      .lte("date", to),
    db.from("workout_plans").select("day, done, workout:workouts (category)").eq("user_id", userId).eq("done", true).gte("day", from).lte("day", to),
  ]);
  const byDate = new Map((checkins ?? []).map((c) => [c.date as string, c]));
  const moved = new Map<string, { strength: boolean }>();
  for (const w of (workouts ?? []) as unknown as { day: string; workout: { category: string } | null }[]) {
    const cur = moved.get(w.day) ?? { strength: false };
    moved.set(w.day, { strength: cur.strength || w.workout?.category === "strength" });
  }
  const out: InsightDay[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) {
    const c = byDate.get(d);
    out.push({
      date: d,
      sleep: c?.sleep ?? null,
      energy: c?.energy ?? null,
      mood: c?.mood ?? null,
      symptoms: Array.isArray(c?.symptoms) ? (c!.symptoms as string[]) : [],
      hotFlashes: c?.hot_flashes_count ?? null,
      alcohol: c?.alcohol ?? null,
      caffeine: c?.caffeine ?? null,
      strength: moved.get(d)?.strength ?? false,
      moved: moved.has(d),
    });
  }
  return out;
}
