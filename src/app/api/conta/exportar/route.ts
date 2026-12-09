import { NextResponse } from "next/server";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";

export const dynamic = "force-dynamic";

/** Tabelas com dados da utilizadora (lidas com a sessão dela: a RLS garante que só vê os seus). */
const TABLES: { table: string; key?: string }[] = [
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
  { table: "referrals", key: "referrer_id" },
  { table: "ai_conversations" },
];

/** Exportar os meus dados (RGPD, art. 15.º e 20.º): um ficheiro JSON com tudo. */
export async function GET() {
  if (!isSupabaseConfigured()) return NextResponse.json({ error: "não configurado" }, { status: 503 });
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return NextResponse.json({ error: "sem sessão" }, { status: 401 });
  const userId = auth.user.id;

  const out: Record<string, unknown> = {
    exported_at: new Date().toISOString(),
    account: { id: userId, email: auth.user.email, created_at: auth.user.created_at },
  };
  for (const { table, key = "user_id" } of TABLES) {
    const { data, error } = await supabase.from(table).select("*").eq(key, userId);
    out[table] = error ? [] : data;
  }
  const conversations = (out.ai_conversations as { id: string }[]) ?? [];
  if (conversations.length) {
    const { data } = await supabase.from("ai_messages").select("*").in("conversation_id", conversations.map((c) => c.id));
    out.ai_messages = data ?? [];
  } else out.ai_messages = [];

  // Dados que o browser não lê diretamente, mas que também são dela.
  const admin = createServiceClient();
  const [{ data: quiz }, { data: usage }] = await Promise.all([
    admin.from("quiz_sessions").select("created_at, answers, consents, utm_source, utm_medium, utm_campaign, locale").eq("user_id", userId),
    admin.from("ai_usage").select("*").eq("user_id", userId),
  ]);
  out.quiz_sessions = quiz ?? [];
  out.ai_usage = usage ?? [];

  const date = new Date().toISOString().slice(0, 10);
  return new NextResponse(JSON.stringify(out, null, 2), {
    headers: {
      "content-type": "application/json; charset=utf-8",
      "content-disposition": `attachment; filename="nutriphase-dados-${date}.json"`,
      "cache-control": "no-store",
    },
  });
}
