import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createServiceClient } from "@/lib/supabase/server";
import { addDays } from "@/lib/dates";
import { readProteinTargetHistory } from "@/server/app/profile";
import { ACHIEVEMENT_IDS, earnedAchievements, type AchievementData, type AchievementId } from "@/lib/achievements/rules";

/** Janela usada para a proteína (as outras conquistas usam todo o histórico). */
const PROTEIN_DAYS = 60;

export async function loadAchievementData(db: SupabaseClient, userId: string, today: string): Promise<AchievementData> {
  const since = addDays(today, -PROTEIN_DAYS);
  const [checkins, workouts, meals, logs, targets] = await Promise.all([
    db.from("checkins").select("date").eq("user_id", userId).order("date", { ascending: false }).limit(1000),
    db.from("workout_plans").select("day, workout:workouts (category)").eq("user_id", userId).eq("done", true).order("day", { ascending: false }).limit(2000),
    db.from("meal_plans").select("day, recipe:recipes (protein_g)").eq("user_id", userId).eq("done", true).gte("day", since),
    db.from("meal_logs").select("date, protein_g").eq("user_id", userId).eq("confirmed", true).gte("date", since),
    readProteinTargetHistory(db, userId),
  ]);

  const eaten = new Map<string, number>();
  const add = (d: string, g: number | null | undefined) => eaten.set(d, (eaten.get(d) ?? 0) + Number(g ?? 0));
  for (const m of (meals.data ?? []) as unknown as { day: string; recipe: { protein_g: number } | null }[]) add(m.day, m.recipe?.protein_g);
  for (const l of (logs.data ?? []) as { date: string; protein_g: number | null }[]) add(l.date, l.protein_g);
  const targetRows = targets;
  const targetOn = (d: string) => [...targetRows].reverse().find((t) => t.start_date <= d)?.protein_g ?? 0;

  return {
    checkinDates: ((checkins.data ?? []) as { date: string }[]).map((c) => c.date),
    doneWorkouts: ((workouts.data ?? []) as unknown as { day: string; workout: { category: string } | null }[])
      .filter((w) => w.workout)
      .map((w) => ({ day: w.day, category: w.workout!.category })),
    protein: [...eaten].map(([date, g]) => ({ date, eaten: Math.round(g), target: targetOn(date) })),
    doctorExport: false,
  };
}

/**
 * Atribui as conquistas que ela já ganhou e ainda não tinha. Devolve as novas.
 * Nunca falha o pedido de quem a chama: em caso de erro, tenta outra vez na próxima ação.
 */
export async function awardAchievements(userId: string, today: string, extra: AchievementId[] = [], db: SupabaseClient = createServiceClient()): Promise<AchievementId[]> {
  try {
    const { data: have } = await db.from("user_achievements").select("achievement_id").eq("user_id", userId);
    const owned = new Set(((have ?? []) as { achievement_id: string }[]).map((r) => r.achievement_id));
    const needsData = ACHIEVEMENT_IDS.some((id) => id !== "first_doctor_export" && !owned.has(id));
    const earned = needsData ? earnedAchievements(await loadAchievementData(db, userId, today)) : [];
    const fresh = [...new Set([...earned, ...extra])].filter((id) => !owned.has(id));
    if (!fresh.length) return [];
    const { error } = await db
      .from("user_achievements")
      .upsert(fresh.map((achievement_id) => ({ user_id: userId, achievement_id })), { onConflict: "user_id,achievement_id", ignoreDuplicates: true });
    return error ? [] : fresh;
  } catch (error) {
    console.error("[conquistas] falha a atribuir", error);
    return [];
  }
}

export interface AchievementView {
  id: AchievementId;
  title: string;
  description: string;
  earnedAt: string | null;
}

/** Catálogo com as que ela já tem (para "Eu" e para o aviso no Hoje). */
export async function listAchievements(db: SupabaseClient, userId: string, locale: string): Promise<AchievementView[]> {
  const [{ data: catalog }, { data: mine }] = await Promise.all([
    db.from("achievements").select("id, title, description, sort").order("sort"),
    db.from("user_achievements").select("achievement_id, earned_at").eq("user_id", userId),
  ]);
  const earned = new Map(((mine ?? []) as { achievement_id: string; earned_at: string }[]).map((r) => [r.achievement_id, r.earned_at]));
  const pick = (v: Record<string, string> | null) => (v ? (v[locale] ?? v["pt-PT"] ?? "") : "");
  return ((catalog ?? []) as { id: AchievementId; title: Record<string, string>; description: Record<string, string> }[]).map((a) => ({
    id: a.id,
    title: pick(a.title),
    description: pick(a.description),
    earnedAt: earned.get(a.id) ?? null,
  }));
}
