import "server-only";
import { cache } from "react";
import { isSupabaseConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

export interface ProfileSummary {
  id: string;
  name: string | null;
  birth_date: string | null;
  locale: string | null;
}

/** Utilizadora e perfil do pedido atual (uma consulta por pedido). */
export const getCurrentUser = cache(async () => {
  if (!isSupabaseConfigured()) return { user: null, profile: null };
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return { user: null, profile: null };
  const { data: profile } = await supabase
    .from("profiles")
    .select("id, name, birth_date, locale")
    .eq("id", data.user.id)
    .maybeSingle<ProfileSummary>();
  return { user: data.user, profile };
});
