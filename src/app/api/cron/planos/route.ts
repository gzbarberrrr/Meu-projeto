import { NextResponse, type NextRequest } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { createServiceClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import { addDays, hourIn, todayIn, weekday } from "@/lib/dates";
import { generateWeekPlan } from "@/server/plans/generate";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

function authorized(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  const given = request.headers.get("authorization") ?? "";
  const expected = `Bearer ${secret}`;
  return Boolean(secret) && given.length === expected.length && timingSafeEqual(Buffer.from(given), Buffer.from(expected));
}

/**
 * De hora a hora, para quem acabou de entrar num novo dia (00:00 no fuso dela):
 * - garante que o plano da semana existe (todos os dias, para nunca abrir a app sem plano);
 * - ao domingo, prepara já a semana seguinte, com receitas e treinos diferentes das últimas semanas,
 *   para a lista de compras estar pronta antes de segunda-feira.
 */
export async function GET(request: NextRequest) {
  if (!authorized(request)) return NextResponse.json({ error: "não autorizado" }, { status: 401 });
  if (!isSupabaseConfigured()) return NextResponse.json({ skipped: "sem base de dados" });
  const db = createServiceClient();
  const now = new Date();
  const result = { checked: 0, generated: 0, errors: 0 };
  const [{ data: profiles }, { data: subs }] = await Promise.all([
    db.from("profiles").select("id, timezone").not("onboarding_completed_at", "is", null).limit(20000),
    db.from("subscriptions").select("user_id, current_period_end").in("status", ["active", "trialing"]),
  ]);
  const active = new Set((subs ?? []).filter((s) => !s.current_period_end || new Date(s.current_period_end) > now).map((s) => s.user_id));
  for (const p of profiles ?? []) {
    const tz = p.timezone || "Europe/Lisbon";
    const today = todayIn(tz, now);
    if (hourIn(tz, now) !== 0) continue;
    result.checked++;
    if (!active.has(p.id)) continue;
    const days = weekday(today) === 0 ? [today, addDays(today, 1)] : [today];
    for (const date of days) {
      try {
        const r = await generateWeekPlan(p.id, { date, db });
        if (r.status === "created") result.generated++;
      } catch {
        result.errors++;
      }
    }
  }
  return NextResponse.json(result);
}
