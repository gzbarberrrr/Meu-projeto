import "server-only";
import { saveTargets } from "@/server/app/targets";
import type Stripe from "stripe";
import { createServiceClient } from "@/lib/supabase/server";
import { calculateTargets } from "@/lib/nutrition/targets";
import { routing, type Locale } from "@/i18n/routing";
import { getQuizSession, type QuizSession } from "@/server/quiz/sessions";
import { sendUserEmail } from "@/server/email/send";
import { getStripe } from "./stripe";
import { upsertSubscriptionForUser } from "./subscriptions";
import { recordReferralJoin } from "@/server/referrals";
import { LOCALE_META } from "@/i18n/locales";

export interface ProvisionResult {
  userId: string;
  email: string;
  quizSessionId: string | null;
  locale: Locale;
  subscription: Stripe.Subscription;
  /** Conta criada por este pagamento (só então se entra automaticamente). */
  accountCreatedAtCheckout: boolean;
}

const asLocale = (v: unknown): Locale => (routing.locales.includes(v as Locale) ? (v as Locale) : routing.defaultLocale);

/**
 * Depois de um pagamento concluído: garante a conta, aplica as respostas do quiz ao perfil,
 * guarda as metas e a subscrição. Idempotente: pode correr no webhook e no regresso do
 * pagamento ao mesmo tempo, as vezes que for preciso.
 */
export async function provisionCheckout(checkoutSessionId: string): Promise<ProvisionResult> {
  const stripe = getStripe();
  const session = await stripe.checkout.sessions.retrieve(checkoutSessionId, { expand: ["subscription"] });
  if (session.mode !== "subscription" || session.status !== "complete") {
    throw new Error("Pagamento ainda não concluído.");
  }
  const subscription =
    typeof session.subscription === "string"
      ? await stripe.subscriptions.retrieve(session.subscription)
      : (session.subscription as Stripe.Subscription | null);
  if (!subscription) throw new Error("Pagamento sem subscrição.");

  const email = (session.customer_details?.email ?? session.customer_email ?? "").toLowerCase();
  if (!email) throw new Error("Pagamento sem email.");

  const meta = session.metadata ?? {};
  const quiz = meta.quiz_session_id ? await getQuizSession(meta.quiz_session_id) : null;
  const locale = asLocale(meta.locale ?? quiz?.locale);
  const db = createServiceClient();

  // 1. Conta: a da sessão iniciada, a que já tem este email, ou uma nova.
  let userId = meta.user_id || null;
  let created = false;
  if (!userId) {
    const { data: existing } = await db.rpc("user_id_by_email", { p_email: email });
    userId = (existing as string | null) ?? null;
  }
  if (!userId) {
    const { data, error } = await db.auth.admin.createUser({
      email,
      email_confirm: true,
      user_metadata: { name: quiz?.name ?? undefined, locale },
    });
    if (data.user) {
      userId = data.user.id;
      created = true;
    } else {
      // Corrida com o outro pedido (webhook vs regresso do pagamento): a conta já existe.
      const { data: again } = await db.rpc("user_id_by_email", { p_email: email });
      userId = (again as string | null) ?? null;
      if (!userId) throw new Error(`Não foi possível criar a conta: ${error?.message}`);
    }
  }

  // 2. Respostas do quiz → perfil (só uma vez: quem "reclama" a sessão aplica-a).
  if (quiz) {
    const { data: claimed } = await db
      .from("quiz_sessions")
      .update({ converted: true, user_id: userId, ...(created ? { account_created_at_checkout: true } : {}) })
      .eq("id", quiz.id)
      .eq("converted", false)
      .select("id")
      .maybeSingle();
    if (claimed) await applyQuizToAccount(userId, quiz);
  }

  // 3. Subscrição (sempre o estado mais recente do Stripe).
  const { data: prior } = await db.from("subscriptions").select("stripe_subscription_id").eq("user_id", userId).maybeSingle();
  await upsertSubscriptionForUser(userId, subscription);

  // 3b. Convite de uma amiga: liga-a a quem convidou (a recompensa chega com o primeiro pagamento).
  if (meta.referral_code) {
    await recordReferralJoin({
      code: meta.referral_code,
      referredId: userId,
      checkoutSessionId: session.id,
      alreadyCustomer: Boolean(prior?.stripe_subscription_id && prior.stripe_subscription_id !== subscription.id),
    }).catch((e) => console.error("[convites] falha a registar", e));
  }

  // 4. Email de boas-vindas (o registo de envios impede repetições).
  await sendUserEmail(userId, email, locale, "welcome", { name: quiz?.name ?? null }).catch(() => undefined);

  const { data: q } = quiz
    ? await db.from("quiz_sessions").select("account_created_at_checkout").eq("id", quiz.id).maybeSingle()
    : { data: null };

  return {
    userId,
    email,
    quizSessionId: quiz?.id ?? null,
    locale,
    subscription,
    accountCreatedAtCheckout: Boolean(q?.account_created_at_checkout),
  };
}

/** Passa as respostas do quiz para o perfil, os consentimentos, o peso e as metas. */
export async function applyQuizToAccount(userId: string, quiz: QuizSession) {
  const db = createServiceClient();
  const a = quiz.answers;

  const targets =
    a.age && a.heightCm && a.weightKg && a.activity && a.goal
      ? calculateTargets({ ageYears: a.age, heightCm: a.heightCm, weightKg: a.weightKg, activityLevel: a.activity, goal: a.goal })
      : null;

  const { data: profile } = await db.from("profiles").select("name").eq("id", userId).maybeSingle();
  await db
    .from("profiles")
    .update({
      ...(profile?.name ? {} : { name: quiz.name }),
      locale: quiz.locale,
      country: LOCALE_META[asLocale(quiz.locale)].country,
      timezone: LOCALE_META[asLocale(quiz.locale)].timezone,
      phase: a.phase ?? null,
      hrt: a.hrt ?? null,
      goal: targets?.effectiveGoal ?? a.goal ?? null,
      height_cm: a.heightCm ?? null,
      limitations: a.limitations ?? [],
      restrictions: a.restrictions ?? [],
      foods_to_avoid: a.dislikes ?? [],
      cooking_time: a.cookingTime ?? null,
      activity_level: a.activity ?? null,
      strength_experience: a.strength ?? null,
      symptoms: a.symptoms ?? [],
      main_symptom: a.mainSymptom ?? a.symptoms?.[0] ?? null,
      ai_enabled: quiz.consents.ai_features?.granted === true,
    })
    .eq("id", userId);

  // Consentimentos com a data e a versão do momento em que foram dados.
  const consentRows = Object.entries(quiz.consents).map(([kind, c]) => ({
    user_id: userId,
    kind,
    version: c!.version,
    granted: c!.granted,
    created_at: c!.at,
  }));
  if (consentRows.length) await db.from("consents").insert(consentRows);

  const today = new Date().toISOString().slice(0, 10);
  if (a.weightKg) {
    await db.from("weight_logs").upsert({ user_id: userId, date: today, weight_kg: a.weightKg }, { onConflict: "user_id,date" });
  }
  if (targets) await saveTargets(db, userId, targets, today);
}
