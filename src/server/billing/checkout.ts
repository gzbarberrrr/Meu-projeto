"use server";

import { redirect } from "next/navigation";
import { getLocale } from "next-intl/server";
import { cookies } from "next/headers";
import type Stripe from "stripe";
import { getFirstWeekPrice, getPrices, getTrialMode, TRIAL_DAYS, type Plan } from "@/config/pricing";
import { publicEnv } from "@/lib/env";
import { parseUtm, UTM_COOKIE } from "@/lib/analytics/events";
import { createServiceClient } from "@/lib/supabase/server";
import { getCurrentUser, hasActiveSubscription } from "@/lib/auth/session";
import { emailHasAccess } from "./access";
import { canUseServerStorage, getQuizSession, isUuid } from "@/server/quiz/sessions";
import { readOfferToken } from "@/server/security/tokens";
import { REFERRAL_COOKIE, REFERRAL_TRIAL_DAYS, normalizeReferralCode } from "@/lib/referrals/code";
import { referrerOf } from "@/server/referrals";
import { getStripe, isStripeConfigured } from "./stripe";
import { asLocale, localePrefix, LOCALE_META } from "@/i18n/locales";

export interface CheckoutState {
  error?: "notConfigured" | "generic" | "alreadySubscribed";
}

/** Cria a sessão de pagamento do Stripe e leva a utilizadora para lá. */
export async function startCheckout(_: CheckoutState, formData: FormData): Promise<CheckoutState> {
  const locale = await getLocale();
  const plan: Plan = formData.get("plan") === "monthly" ? "monthly" : "annual";
  const prices = getPrices(asLocale(locale));
  const price = prices[plan];
  if (!isStripeConfigured() || !price.stripePriceId) return { error: "notConfigured" };

  const quizId = formData.get("s");
  const quiz = isUuid(quizId) ? await getQuizSession(quizId) : null;
  const { user } = await getCurrentUser();
  const prefix = localePrefix(locale);
  // Quem já é cliente vai para a app; nunca abrir um segundo pagamento.
  if (user && (await hasActiveSubscription())) redirect(`${prefix}/hoje`);
  if (!user && quiz?.email && canUseServerStorage() && (await emailHasAccess(createServiceClient(), quiz.email))) {
    return { error: "alreadySubscribed" };
  }
  const jar = await cookies();
  const utm = parseUtm(jar.get(UTM_COOKIE)?.value);
  // Convite de uma amiga: 1 mês grátis (nunca para a própria pessoa que convidou).
  const referralCode = normalizeReferralCode(jar.get(REFERRAL_COOKIE)?.value);
  const referrerId = referralCode && canUseServerStorage() ? await referrerOf(referralCode) : null;
  const referral = referrerId && referrerId !== user?.id ? referralCode : null;

  const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = [{ price: price.stripePriceId, quantity: 1 }];
  const trialMode = getTrialMode();
  if (trialMode === "first_week_1eur" && !referral) {
    const firstWeek = getFirstWeekPrice();
    if (!firstWeek.stripePriceId) return { error: "notConfigured" };
    // Cobrado já; a subscrição só começa a cobrar depois dos 7 dias.
    lineItems.push({ price: firstWeek.stripePriceId, quantity: 1 });
  }

  const offer = quiz ? readOfferToken(quiz.id, String(formData.get("oferta") ?? "")) : null;
  const coupon = offer ? process.env.STRIPE_RECOVERY_COUPON_ID : undefined;

  let url: string | null = null;
  try {
    const session = await getStripe().checkout.sessions.create({
      mode: "subscription",
      line_items: lineItems,
      subscription_data: {
        trial_period_days: referral ? REFERRAL_TRIAL_DAYS : TRIAL_DAYS,
        metadata: { quiz_session_id: quiz?.id ?? "", user_id: user?.id ?? "", referral_code: referral ?? "" },
      },
      payment_method_collection: "always",
      customer_email: user?.email ?? quiz?.email ?? undefined,
      client_reference_id: user?.id ?? quiz?.id ?? undefined,
      locale: LOCALE_META[asLocale(locale)].stripe,
      ...(coupon ? { discounts: [{ coupon }] } : { allow_promotion_codes: true }),
      metadata: {
        quiz_session_id: quiz?.id ?? "",
        user_id: user?.id ?? "",
        locale,
        plan,
        trial_mode: referral ? "referral_30_days" : trialMode,
        referral_code: referral ?? "",
        ...utm,
      },
      success_url: `${publicEnv.siteUrl}/api/checkout/concluido?session_id={CHECKOUT_SESSION_ID}&locale=${locale}`,
      cancel_url: `${publicEnv.siteUrl}${prefix}/planos${quiz ? `?s=${quiz.id}` : ""}`,
    });
    url = session.url;
    if (quiz) await createServiceClient().from("quiz_sessions").update({ checkout_session_id: session.id }).eq("id", quiz.id);
  } catch (error) {
    console.error("[checkout] falha a criar a sessão de pagamento", error);
    return { error: "generic" };
  }
  if (!url) return { error: "generic" };
  redirect(url);
}
