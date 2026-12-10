import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { addDays } from "@/lib/dates";
import { mealLogInputSchema, mealTotals } from "@/lib/ai/meal-estimate";
import { getAppProfile, profileToday } from "@/server/app/profile";
import { awardAchievements } from "@/server/achievements";

export const dynamic = "force-dynamic";

const MAX_BYTES = 5 * 1024 * 1024;

/**
 * Grava uma refeição registada (por fotografia ou à mão), só depois de ela confirmar.
 * A fotografia só é guardada se ela escolher guardá-la, na pasta dela (privada).
 */
export async function POST(request: Request) {
  const form = await request.formData().catch(() => null);
  let raw: unknown = null;
  try {
    raw = JSON.parse(String(form?.get("dados") ?? ""));
  } catch {
    raw = null;
  }
  const parsed = mealLogInputSchema.safeParse(raw);
  if (!parsed.success) return NextResponse.json({ error: "invalid" }, { status: 400 });
  const profile = await getAppProfile();
  if (!profile) return NextResponse.json({ error: "signed_out" }, { status: 401 });
  const today = profileToday(profile);
  const m = parsed.data;
  if (m.date > today || m.date < addDays(today, -60)) return NextResponse.json({ error: "invalid" }, { status: 400 });

  const supabase = await createClient();
  let photoPath: string | null = null;
  const photo = form?.get("foto");
  if (m.source === "photo" && photo instanceof File && photo.size > 0) {
    if (photo.type !== "image/jpeg" || photo.size > MAX_BYTES) return NextResponse.json({ error: "invalid" }, { status: 400 });
    const path = `${profile.id}/${m.date}-${crypto.randomUUID()}.jpg`;
    const { error } = await supabase.storage.from("meal-photos").upload(path, photo, { contentType: "image/jpeg", upsert: false });
    if (!error) photoPath = path;
  }

  const totals = mealTotals(m.foods);
  const { error } = await supabase.from("meal_logs").insert({
    user_id: profile.id,
    date: m.date,
    source: m.source,
    meal_type: m.mealType,
    foods: m.foods,
    kcal: totals.kcal,
    protein_g: totals.proteinG,
    carbs_g: totals.carbsG,
    fat_g: totals.fatG,
    confirmed: true,
    photo_path: photoPath,
  });
  if (error) {
    if (photoPath) await supabase.storage.from("meal-photos").remove([photoPath]);
    return NextResponse.json({ error: "server" }, { status: 500 });
  }
  await awardAchievements(profile.id, today);
  return NextResponse.json({ ok: true });
}
