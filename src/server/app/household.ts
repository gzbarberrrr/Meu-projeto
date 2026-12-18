"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth/session";

const MAX_HOUSEHOLD = 8;

/** Para quantas pessoas ela cozinha ao almoço e ao jantar. Só muda a lista de compras e as quantidades. */
export async function setHouseholdSize(size: number): Promise<{ ok: boolean }> {
  const n = Math.round(Number(size));
  if (!Number.isFinite(n) || n < 1 || n > MAX_HOUSEHOLD) return { ok: false };
  const { user } = await getCurrentUser();
  if (!user) return { ok: false };
  const supabase = await createClient();
  const { error } = await supabase.from("profiles").update({ household_size: n }).eq("id", user.id);
  if (error) return { ok: false };
  revalidatePath("/", "layout");
  return { ok: true };
}
