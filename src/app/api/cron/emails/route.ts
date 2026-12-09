import { NextResponse, type NextRequest } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { getPrices } from "@/config/pricing";
import { formatDate, formatMoney } from "@/lib/format";
import { createServiceClient } from "@/lib/supabase/server";
import { canUseServerStorage } from "@/server/quiz/sessions";
import { sendFunnelEmail, sendUserEmail } from "@/server/email/send";
import { dueRecoveryTemplate, isTrialReminderDue } from "@/server/email/schedule";
import type { Locale } from "@/i18n/routing";

export const dynamic = "force-dynamic";

function authorized(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  const given = request.headers.get("authorization") ?? "";
  const expected = `Bearer ${secret}`;
  return Boolean(secret) && given.length === expected.length && timingSafeEqual(Buffer.from(given), Buffer.from(expected));
}

/** Corre de hora a hora: sequência de recuperação e aviso do fim do período grátis. */
export async function GET(request: NextRequest) {
  if (!authorized(request)) return NextResponse.json({ error: "não autorizado" }, { status: 401 });
  if (!canUseServerStorage()) return NextResponse.json({ skipped: "sem base de dados" });

  const db = createServiceClient();
  const now = new Date();
  const result = { recovery: 0, trialReminders: 0, errors: 0 };

  const since = new Date(now.getTime() - 11 * 24 * 3_600_000).toISOString();
  const { data: sessions } = await db
    .from("quiz_sessions")
    .select("id, email_captured_at")
    .not("email", "is", null)
    .eq("converted", false)
    .is("unsubscribed_at", null)
    .gte("email_captured_at", since)
    .limit(5000);
  for (const s of sessions ?? []) {
    const template = dueRecoveryTemplate(new Date(s.email_captured_at), now);
    if (!template) continue;
    try {
      if (await sendFunnelEmail(s.id, template)) result.recovery++;
    } catch {
      result.errors++;
    }
  }

  const { data: trials } = await db
    .from("subscriptions")
    .select("user_id, trial_end, plan")
    .eq("status", "trialing")
    .is("trial_reminder_sent_at", null)
    .gte("trial_end", now.toISOString())
    .limit(5000);
  for (const sub of trials ?? []) {
    if (!sub.trial_end || !isTrialReminderDue(new Date(sub.trial_end), now)) continue;
    try {
      const [{ data: user }, { data: profile }] = await Promise.all([
        db.auth.admin.getUserById(sub.user_id),
        db.from("profiles").select("name, locale").eq("id", sub.user_id).maybeSingle(),
      ]);
      const email = user.user?.email;
      if (!email) continue;
      const locale = (profile?.locale ?? "pt-PT") as Locale;
      const prices = getPrices(locale);
      const plan = sub.plan === "monthly" ? prices.monthly : prices.annual;
      const sent = await sendUserEmail(sub.user_id, email, locale, "trial_ending", {
        name: profile?.name ?? null,
        values: {
          date: formatDate(new Date(sub.trial_end), locale),
          price: formatMoney(plan.amountCents, plan.currency, locale),
        },
      });
      await db.from("subscriptions").update({ trial_reminder_sent_at: now.toISOString() }).eq("user_id", sub.user_id);
      if (sent) result.trialReminders++;
    } catch {
      result.errors++;
    }
  }

  return NextResponse.json(result);
}
