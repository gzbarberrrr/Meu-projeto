import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { grantsAccess, type SubscriptionAccessRow } from "@/lib/billing/access";

/**
 * Já há uma cliente com este email e acesso à app? Serve para não cobrar duas vezes
 * a quem volta a fazer o quiz sem ter a sessão iniciada. Só com o cliente de serviço.
 */
export async function emailHasAccess(db: SupabaseClient, email: string | null | undefined, now = new Date()) {
  if (!email) return false;
  const { data: userId } = await db.rpc("user_id_by_email", { p_email: email.toLowerCase() });
  if (!userId) return false;
  const { data } = await db.from("subscriptions").select("status, current_period_end").eq("user_id", userId);
  return ((data ?? []) as SubscriptionAccessRow[]).some((row) => grantsAccess(row, now));
}
