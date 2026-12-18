"use server";

import { revalidatePath } from "next/cache";
import { createServiceClient } from "@/lib/supabase/server";
import { getCurrentUser, isAdminUser } from "@/lib/auth/session";

export interface ContentStatus {
  recipes: { drafts: number; published: number };
  workouts: { drafts: number; published: number };
  draftRecipes: { slug: string; title: Record<string, string>; kcal: number; protein_g: number; image_url: string | null }[];
}

/** Estado da biblioteca para o /admin (só a administração chama isto). */
export async function loadContentStatus(): Promise<ContentStatus | null> {
  const { user } = await getCurrentUser();
  if (!isAdminUser(user)) return null;
  const db = createServiceClient();
  const count = (table: "recipes" | "workouts", published: boolean) =>
    db.from(table).select("id", { count: "exact", head: true }).eq("is_sample", false).eq("published", published);
  const [rd, rp, wd, wp, list] = await Promise.all([
    count("recipes", false),
    count("recipes", true),
    count("workouts", false),
    count("workouts", true),
    db.from("recipes").select("slug, title, kcal, protein_g, image_url").eq("is_sample", false).eq("published", false).order("slug").limit(300),
  ]);
  return {
    recipes: { drafts: rd.count ?? 0, published: rp.count ?? 0 },
    workouts: { drafts: wd.count ?? 0, published: wp.count ?? 0 },
    draftRecipes: (list.data ?? []) as ContentStatus["draftRecipes"],
  };
}

export type PublishState = { ok: boolean; recipes?: number; workouts?: number; error?: "name" | "confirm" | "forbidden" | "failed" };

/**
 * Publica as receitas e os treinos em rascunho DEPOIS da revisão da nutricionista (secção 17).
 * Fica registado quem reviu e quando; a base de dados recusa publicar sem imagem.
 */
export async function publishReviewedContent(_: PublishState, form: FormData): Promise<PublishState> {
  const { user } = await getCurrentUser();
  if (!isAdminUser(user)) return { ok: false, error: "forbidden" };
  const reviewer = String(form.get("reviewer") ?? "").trim();
  if (reviewer.length < 3) return { ok: false, error: "name" };
  if (form.get("confirm") !== "on") return { ok: false, error: "confirm" };
  const db = createServiceClient();
  const now = new Date().toISOString();
  const r = await db
    .from("recipes")
    .update({ published: true, reviewed_by: reviewer, reviewed_at: now })
    .eq("is_sample", false)
    .eq("published", false)
    .not("image_url", "is", null)
    .select("id");
  // Treinos: primeiro a data de revisão, depois a publicação (a base de dados confirma exercícios e imagens).
  await db.from("workouts").update({ reviewed_at: now }).eq("is_sample", false).eq("published", false).not("image_url", "is", null);
  const w = await db.from("workouts").update({ published: true }).eq("is_sample", false).eq("published", false).not("reviewed_at", "is", null).select("id");
  if (r.error || w.error) return { ok: false, error: "failed" };
  revalidatePath("/", "layout");
  return { ok: true, recipes: r.data?.length ?? 0, workouts: w.data?.length ?? 0 };
}
