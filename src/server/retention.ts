import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { retentionCutoffs } from "@/lib/retention";

/** Limpeza diária: apaga ou desliga da pessoa o que já passou do prazo. Nunca lança erro. */
export async function runRetention(db: SupabaseClient, now = new Date()) {
  const c = retentionCutoffs(now);
  const results: Record<string, string> = {};
  const step = async (name: string, op: PromiseLike<{ error: unknown }>) => {
    try {
      const { error } = await op;
      results[name] = error ? "erro" : "ok";
    } catch {
      results[name] = "erro";
    }
  };
  await step("quiz_sessions", db.from("quiz_sessions").delete().is("user_id", null).lt("updated_at", c.quizWithoutAccount));
  await step("email_log", db.from("email_log").delete().is("user_id", null).lt("created_at", c.funnelEmailLog));
  await step("notification_log", db.from("notification_log").delete().lt("created_at", c.notificationLog));
  await step("ai_usage", db.from("ai_usage").update({ user_id: null }).not("user_id", "is", null).lt("created_at", c.aiUsageLinked));
  return results;
}
