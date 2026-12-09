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

/** Subscrição ativa ou em período experimental (a mesma regra da base de dados). */
export const hasActiveSubscription = cache(async () => {
  if (!isSupabaseConfigured()) return false;
  const supabase = await createClient();
  const { data } = await supabase.rpc("has_active_subscription");
  return data === true;
});

export function isAdminUser(user: { app_metadata?: Record<string, unknown> } | null) {
  return user?.app_metadata?.role === "admin";
}
