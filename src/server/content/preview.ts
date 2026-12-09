import "server-only";
import { createClient } from "@supabase/supabase-js";
import { isSupabaseConfigured, publicEnv } from "@/lib/env";
import type { PreviewRecipe, PreviewWorkout } from "@/lib/quiz/preview";

/** Conteúdos publicados (leitura pública, respeita RLS). Sem base de dados: listas vazias. */
export async function getPublishedPreviewContent(): Promise<{ recipes: PreviewRecipe[]; workouts: PreviewWorkout[] }> {
  if (!isSupabaseConfigured()) return { recipes: [], workouts: [] };
  const db = createClient(publicEnv.supabaseUrl, publicEnv.supabaseAnonKey, { auth: { persistSession: false } });
  const [recipes, workouts] = await Promise.all([
    db
      .from("recipes")
      .select("id, slug, title, image_url, meal_types, kcal, protein_g, prep_minutes, suitable_for, benefits, helps_symptoms, regions")
      .eq("published", true)
      .limit(500),
    db.from("workouts").select("id, slug, title, image_url, category, duration_minutes, unsuitable_for").eq("published", true).limit(200),
  ]);
  return { recipes: (recipes.data ?? []) as PreviewRecipe[], workouts: (workouts.data ?? []) as PreviewWorkout[] };
}
