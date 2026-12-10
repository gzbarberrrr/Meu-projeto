import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createTranslator } from "next-intl";
import ptPT from "../../../messages/pt-PT.json";
import ptBR from "../../../messages/pt-BR.json";
import type { Locale } from "@/i18n/routing";
import { minutesIn, todayIn, weekStart, weekday } from "@/lib/dates";
import {
  LATE_WINDOW_MINUTES,
  daySlots,
  dueSlots,
  messageFor,
  slotTime,
  strengthNudgeDue,
  toMinutes,
  type MessageContext,
  type NotificationKind,
  type NotificationSettings,
} from "@/lib/notifications/plan";
import { sendUserEmail } from "@/server/email/send";
import { readTargets } from "@/server/app/profile";
import { isPushConfigured, sendPush, type PushTarget } from "./push";

const MESSAGES = { "pt-PT": ptPT, "pt-BR": ptBR } as const;
type Localized = Record<string, string> | null;
const pick = (v: Localized, locale: Locale) => (v ? (v[locale] ?? v["pt-PT"] ?? "") : "");

interface ProfileRow {
  id: string;
  name: string | null;
  locale: string | null;
  timezone: string | null;
  reminders: NotificationSettings | null;
  weekly_email: boolean;
  onboarding_completed_at: string;
}

export interface NotificationRunResult {
  push: number;
  emails: number;
  skipped: number;
  errors: number;
}

/** Contexto só do que é preciso para as notificações que estão para sair. */
async function loadContext(db: SupabaseClient, p: ProfileRow, kinds: NotificationKind[], today: string, locale: Locale): Promise<MessageContext> {
  const ctx: MessageContext = { name: p.name, checkedInToday: false, dinner: null, workoutToday: null, strengthDue: false, waterMet: false, reportReady: false };
  const jobs: Promise<void>[] = [];
  if (kinds.includes("checkin")) {
    jobs.push(
      (async () => {
        const { data } = await db.from("checkins").select("id").eq("user_id", p.id).eq("date", today).maybeSingle();
        ctx.checkedInToday = Boolean(data);
      })(),
    );
  }
  if (kinds.includes("dinner")) {
    jobs.push(
      (async () => {
        const { data } = await db.from("meal_plans").select("recipe:recipes (title)").eq("user_id", p.id).eq("day", today).eq("meal_type", "dinner").maybeSingle();
        const title = pick((data as unknown as { recipe: { title: Localized } | null } | null)?.recipe?.title ?? null, locale);
        ctx.dinner = title || null;
      })(),
    );
  }
  if (kinds.includes("workout")) {
    jobs.push(
      (async () => {
        const [{ data: todays }, { data: lastStrength }] = await Promise.all([
          db.from("workout_plans").select("done, workout:workouts (title, category)").eq("user_id", p.id).eq("day", today),
          db
            .from("workout_plans")
            .select("day, workout:workouts!inner (category)")
            .eq("user_id", p.id)
            .eq("done", true)
            .eq("workout.category", "strength")
            .order("day", { ascending: false })
            .limit(1)
            .maybeSingle(),
        ]);
        const rows = (todays ?? []) as unknown as { done: boolean; workout: { title: Localized; category: string } | null }[];
        const main = rows.find((r) => r.workout?.category === "strength") ?? rows[0];
        ctx.workoutToday = main ? { title: pick(main.workout?.title ?? null, locale), done: rows.some((r) => r.done) } : null;
        ctx.strengthDue = strengthNudgeDue((lastStrength as { day: string } | null)?.day ?? null, p.onboarding_completed_at.slice(0, 10), today);
      })(),
    );
  }
  if (kinds.includes("water")) {
    jobs.push(
      (async () => {
        const [{ data: water }, target] = await Promise.all([
          db.from("water_logs").select("ml").eq("user_id", p.id).eq("date", today).maybeSingle(),
          readTargets(db, p.id, today),
        ]);
        ctx.waterMet = Boolean(target?.water_ml) && (water?.ml ?? 0) >= target!.water_ml;
      })(),
    );
  }
  if (kinds.includes("weekly_report")) {
    jobs.push(
      (async () => {
        const { data } = await db.from("insights").select("id").eq("user_id", p.id).eq("kind", "weekly_report").eq("week_start", weekStart(today)).maybeSingle();
        ctx.reportReady = Boolean(data);
      })(),
    );
  }
  await Promise.all(jobs);
  return ctx;
}

/** Marca como enviada antes de enviar: se já existir (outra execução), não se repete. */
async function claim(db: SupabaseClient, userId: string, today: string, kind: string, channel: "push" | "email") {
  const { error } = await db.from("notification_log").insert({ user_id: userId, local_date: today, kind, channel });
  return !error;
}

/**
 * Corre a cada 15 minutos. Para cada pessoa com subscrição ativa:
 * as (até) 2 notificações do dia que já deviam ter saído, e o email do relatório de domingo.
 */
export async function runNotifications(db: SupabaseClient, now = new Date()): Promise<NotificationRunResult> {
  const result: NotificationRunResult = { push: 0, emails: 0, skipped: 0, errors: 0 };
  const pushOn = isPushConfigured();

  const [{ data: profiles }, { data: subs }] = await Promise.all([
    db.from("profiles").select("id, name, locale, timezone, reminders, weekly_email, onboarding_completed_at").not("onboarding_completed_at", "is", null).limit(50000),
    db.from("subscriptions").select("user_id, current_period_end").in("status", ["active", "trialing"]),
  ]);
  const active = new Set((subs ?? []).filter((s) => !s.current_period_end || new Date(s.current_period_end) > now).map((s) => s.user_id as string));

  // Primeiro decidir quem tem alguma coisa para sair agora (sem ir à base de dados por pessoa).
  const candidates: { p: ProfileRow; today: string; kinds: NotificationKind[]; email: boolean }[] = [];
  for (const p of (profiles ?? []) as ProfileRow[]) {
    if (!active.has(p.id)) continue;
    const tz = p.timezone || "Europe/Lisbon";
    const today = todayIn(tz, now);
    const nowMin = minutesIn(tz, now);
    const kinds = pushOn ? dueSlots(daySlots(p.reminders ?? {}, today), nowMin, new Set()).map((s) => s.kind) : [];
    const reportMin = toMinutes(slotTime("weekly_report", p.reminders?.weekly_report?.time));
    const email = p.weekly_email && weekday(today) === 0 && nowMin >= reportMin && nowMin - reportMin < LATE_WINDOW_MINUTES;
    if (kinds.length || email) candidates.push({ p, today, kinds, email });
  }
  if (!candidates.length) return result;

  const ids = candidates.map((c) => c.p.id);
  const [{ data: sent }, { data: devices }] = await Promise.all([
    db.from("notification_log").select("user_id, local_date, kind").in("user_id", ids).gte("local_date", candidates.reduce((min, c) => (c.today < min ? c.today : min), candidates[0].today)),
    db.from("push_subscriptions").select("user_id, endpoint, p256dh, auth").in("user_id", ids),
  ]);
  const sentKey = new Set((sent ?? []).map((r) => `${r.user_id}|${r.local_date}|${r.kind}`));
  const devicesOf = new Map<string, PushTarget[]>();
  for (const d of devices ?? []) devicesOf.set(d.user_id, [...(devicesOf.get(d.user_id) ?? []), d]);

  for (const { p, today, kinds, email } of candidates) {
    const locale: Locale = p.locale === "pt-BR" ? "pt-BR" : "pt-PT";
    const t = createTranslator({ locale, messages: MESSAGES[locale], namespace: "Notifications" });
    const prefix = locale === "pt-BR" ? "/pt-BR" : "";
    const targets = devicesOf.get(p.id) ?? [];
    const pending = kinds.filter((k) => !sentKey.has(`${p.id}|${today}|${k}`) && targets.length);
    const wantsEmail = email && !sentKey.has(`${p.id}|${today}|weekly_email`);
    if (!pending.length && !wantsEmail) continue;

    try {
      const ctx = await loadContext(db, p, wantsEmail ? [...new Set<NotificationKind>([...pending, "weekly_report"])] : pending, today, locale);

      for (const kind of pending) {
        const message = messageFor(kind, ctx);
        if (!message) {
          // Não faz sentido hoje (ex.: já fez o registo): fica registado para não voltar a tentar.
          await db.from("notification_log").insert({ user_id: p.id, local_date: today, kind, channel: "push", status: "skipped" });
          result.skipped++;
          continue;
        }
        if (!(await claim(db, p.id, today, kind, "push"))) continue;
        const payload = { title: t("title"), body: t(message.key, message.values), url: `${prefix}${message.path}` };
        const outcomes = await Promise.all(targets.map((d) => sendPush(d, payload)));
        const gone = targets.filter((_, i) => outcomes[i] === "gone").map((d) => d.endpoint);
        if (gone.length) await db.from("push_subscriptions").delete().in("endpoint", gone);
        if (outcomes.includes("sent")) result.push++;
        else {
          await db.from("notification_log").update({ status: "failed" }).eq("user_id", p.id).eq("local_date", today).eq("kind", kind);
          result.errors++;
        }
      }

      if (wantsEmail && ctx.reportReady) {
        if (await claim(db, p.id, today, "weekly_email", "email")) {
          const ok = await sendWeeklyEmail(db, p, today, locale);
          if (ok) result.emails++;
          else await db.from("notification_log").update({ status: "failed" }).eq("user_id", p.id).eq("local_date", today).eq("kind", "weekly_email");
        }
      }
    } catch (error) {
      console.error("[notificações] falha", error);
      result.errors++;
    }
  }
  return result;
}

async function sendWeeklyEmail(db: SupabaseClient, p: ProfileRow, today: string, locale: Locale) {
  const [{ data: report }, { data: user }] = await Promise.all([
    db.from("insights").select("text, data").eq("user_id", p.id).eq("kind", "weekly_report").eq("week_start", weekStart(today)).maybeSingle(),
    db.auth.admin.getUserById(p.id),
  ]);
  const to = user?.user?.email;
  if (!report || !to) return false;
  const data = (report.data ?? {}) as { title?: string; suggestion?: string };
  const paragraphs = [data.title, ...String(report.text).split(/\n+/), data.suggestion].filter((x): x is string => Boolean(x && x.trim()));
  return sendUserEmail(p.id, to, locale, "weekly_report", { name: p.name, extraParagraphs: paragraphs });
}
