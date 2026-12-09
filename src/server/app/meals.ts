"use server";

import { createClient, createServiceClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth/session";
import { getAppProfile } from "./profile";

export interface RecipeForLog {
  id: string;
  title: string;
  portion: string;
  kcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
}

const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");

/** Registo à mão: procurar uma receita publicada da NutriPhase (valores da própria receita, nunca inventados). */
export async function searchRecipesForLog(query: string): Promise<RecipeForLog[]> {
  const q = typeof query === "string" ? norm(query.trim()).slice(0, 60) : "";
  if (q.length < 2) return [];
  const { user } = await getCurrentUser();
  if (!user) return [];
  const profile = await getAppProfile();
  const locale = profile?.locale ?? "pt-PT";
  const region = profile?.country === "BR" ? "BR" : "PT";
  const db = createServiceClient();
  const { data } = await db
    .from("recipes")
    .select("id, title, portions, kcal, protein_g, carbs_g, fat_g, regions")
    .eq("published", true)
    .eq("is_sample", false);
  const pick = (v: Record<string, string> | null) => (v ? (v[locale] ?? v["pt-PT"] ?? "") : "");
  return (data ?? [])
    .filter((r) => (r.regions as string[]).includes(region) && norm(pick(r.title as never)).includes(q))
    .slice(0, 8)
    .map((r) => ({
      id: r.id,
      title: pick(r.title as never),
      portion: pick(r.portions as never),
      kcal: r.kcal,
      proteinG: Number(r.protein_g),
      carbsG: Number(r.carbs_g),
      fatG: Number(r.fat_g),
    }));
}

/** Apagar uma refeição registada (e a fotografia, se tiver sido guardada). */
export async function deleteMealLog(id: number): Promise<{ ok: boolean }> {
  if (!Number.isInteger(id)) return { ok: false };
  const supabase = await createClient();
  const { data: row } = await supabase.from("meal_logs").select("id, photo_path, source").eq("id", id).maybeSingle();
  if (!row || row.source === "plan") return { ok: false };
  if (row.photo_path) await supabase.storage.from("meal-photos").remove([row.photo_path]);
  const { error } = await supabase.from("meal_logs").delete().eq("id", id);
  return { ok: !error };
}
