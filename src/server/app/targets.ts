import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { calculateTargets, type Targets } from "@/lib/nutrition/targets";
import { ageOn, parseIsoDate } from "@/lib/age";
import type { ActivityLevel, Goal } from "@/config/nutrition-rules";

/** Única escrita em daily_targets (secção 6). Usa sempre o cliente de serviço. */
export async function saveTargets(db: SupabaseClient, userId: string, targets: Targets, startDate: string) {
  const { error } = await db.from("daily_targets").upsert(
    {
      user_id: userId,
      start_date: startDate,
      kcal: targets.kcal,
      protein_g: targets.proteinG,
      carbs_g: targets.carbsG,
      fat_g: targets.fatG,
      fiber_g: targets.fiberG,
      calcium_mg: targets.calciumMg,
      water_ml: targets.waterMl,
      steps: targets.steps,
      rules_version: targets.rulesVersion,
    },
    { onConflict: "user_id,start_date" },
  );
  if (error) throw error;
}

export interface TargetSource {
  birth_date: string | null;
  height_cm: number | null;
  activity_level: ActivityLevel | null;
  goal: Goal | null;
}

/** Recalcula as metas a partir do perfil e do último peso. Devolve null se faltar algum dado. */
export async function recalculateTargets(db: SupabaseClient, userId: string, today: string): Promise<Targets | null> {
  const [{ data: p }, { data: w }] = await Promise.all([
    db.from("profiles").select("birth_date, height_cm, activity_level, goal").eq("id", userId).maybeSingle<TargetSource>(),
    db
      .from("weight_logs")
      .select("weight_kg")
      .eq("user_id", userId)
      .not("weight_kg", "is", null)
      .order("date", { ascending: false })
      .limit(1)
      .maybeSingle<{ weight_kg: number }>(),
  ]);
  const birth = p?.birth_date ? parseIsoDate(p.birth_date) : null;
  if (!p || !birth || !p.height_cm || !p.activity_level || !p.goal || !w?.weight_kg) return null;
  const targets = calculateTargets({
    ageYears: ageOn(birth, parseIsoDate(today) ?? new Date()),
    heightCm: Number(p.height_cm),
    weightKg: Number(w.weight_kg),
    activityLevel: p.activity_level,
    goal: p.goal,
  });
  await saveTargets(db, userId, targets, today);
  return targets;
}
