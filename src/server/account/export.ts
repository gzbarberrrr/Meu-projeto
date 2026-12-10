import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Tudo o que a NutriPhase guarda sobre a pessoa (RGPD, art. 15.º e 20.º).
 * As tabelas dela são lidas com a sessão dela (a RLS garante que só vê os seus);
 * as que o browser não lê vêm do cliente de serviço, sempre filtradas pelo id dela.
 */
export const USER_TABLES: { table: string; key?: string }[] = [
  { table: "profiles", key: "id" },
  { table: "consents" },
  { table: "daily_targets" },
  { table: "weight_logs" },
  { table: "checkins" },
  { table: "water_logs" },
  { table: "meal_plans" },
  { table: "workout_plans" },
  { table: "meal_logs" },
  { table: "insights" },
  { table: "user_achievements" },
  { table: "subscriptions" },
  { table: "referral_codes" },
  { table: "referrals", key: "referrer_id" },
  { table: "push_subscriptions" },
  { table: "ai_conversations" },
];

/** Chaves técnicas do aparelho: não são informação sobre ela e não devem andar em ficheiros. */
const REDACTED: Record<string, string[]> = { push_subscriptions: ["p256dh", "auth"] };

export type UserExport = Record<string, unknown> & {
  exported_at: string;
  account: { id: string; email: string | null; created_at: string | null };
};

const redact = (table: string, rows: Record<string, unknown>[]) => {
  const hidden = REDACTED[table];
  if (!hidden) return rows;
  return rows.map((r) => Object.fromEntries(Object.entries(r).filter(([k]) => !hidden.includes(k))));
};

export async function collectUserData(
  user: { id: string; email?: string | null; created_at?: string | null },
  db: SupabaseClient,
  service: SupabaseClient,
  now = new Date(),
): Promise<UserExport> {
  const out: UserExport = {
    exported_at: now.toISOString(),
    account: { id: user.id, email: user.email ?? null, created_at: user.created_at ?? null },
  };
  for (const { table, key = "user_id" } of USER_TABLES) {
    const { data, error } = await db.from(table).select("*").eq(key, user.id);
    out[table] = error ? [] : redact(table, (data ?? []) as Record<string, unknown>[]);
  }
  // Se foi convidada por alguém, guarda-se essa ligação (sem dados da outra pessoa).
  const { data: invitedBy } = await service.from("referrals").select("created_at, status").eq("referred_id", user.id);
  out.referral_received = invitedBy ?? [];

  const conversations = (out.ai_conversations as { id: string }[]) ?? [];
  if (conversations.length) {
    const { data } = await db.from("ai_messages").select("*").in("conversation_id", conversations.map((c) => c.id));
    out.ai_messages = data ?? [];
  } else out.ai_messages = [];

  const [{ data: quiz }, { data: usage }, { data: emails }, { data: notifications }] = await Promise.all([
    service.from("quiz_sessions").select("created_at, answers, consents, utm_source, utm_medium, utm_campaign, locale").eq("user_id", user.id),
    service.from("ai_usage").select("*").eq("user_id", user.id),
    service.from("email_log").select("template, status, created_at").eq("user_id", user.id),
    service.from("notification_log").select("*").eq("user_id", user.id),
  ]);
  out.quiz_sessions = quiz ?? [];
  out.ai_usage = usage ?? [];
  out.email_log = emails ?? [];
  out.notification_log = notifications ?? [];
  return out;
}
