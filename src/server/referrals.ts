import "server-only";
import { randomInt } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import type Stripe from "stripe";
import { createServiceClient } from "@/lib/supabase/server";
import { getPrices } from "@/config/pricing";
import { maxReferralRewards, normalizeReferralCode, REFERRAL_ALPHABET } from "@/lib/referrals/code";
import type { Locale } from "@/i18n/routing";

export function generateReferralCode(length = 8): string {
  return Array.from({ length }, () => REFERRAL_ALPHABET[randomInt(REFERRAL_ALPHABET.length)]).join("");
}

/** O código dela (criado na primeira vez). */
export async function getOrCreateReferralCode(userId: string, db: SupabaseClient = createServiceClient()): Promise<string | null> {
  const { data } = await db.from("referral_codes").select("code").eq("user_id", userId).maybeSingle();
  if (data?.code) return data.code as string;
  for (let attempt = 0; attempt < 5; attempt++) {
    const code = generateReferralCode();
    const { error } = await db.from("referral_codes").insert({ user_id: userId, code });
    if (!error) return code;
    // Corrida (outro pedido já criou o dela) ou código repetido: voltar a ler e tentar outro.
    const { data: again } = await db.from("referral_codes").select("code").eq("user_id", userId).maybeSingle();
    if (again?.code) return again.code as string;
  }
  return null;
}

/** De quem é este código (para validar o convite). */
export async function referrerOf(code: unknown, db: SupabaseClient = createServiceClient()): Promise<string | null> {
  const normalized = normalizeReferralCode(code);
  if (!normalized) return null;
  const { data } = await db.from("referral_codes").select("user_id").eq("code", normalized).maybeSingle();
  return (data?.user_id as string | undefined) ?? null;
}

/**
 * Depois do pagamento da amiga: liga-a a quem a convidou. Idempotente (uma linha por pagamento
 * e por amiga). Nunca liga alguém a si própria nem quem já era cliente antes do convite.
 */
export async function recordReferralJoin(
  input: { code: unknown; referredId: string; checkoutSessionId: string; alreadyCustomer: boolean },
  db: SupabaseClient = createServiceClient(),
): Promise<boolean> {
  const code = normalizeReferralCode(input.code);
  if (!code || input.alreadyCustomer) return false;
  const referrerId = await referrerOf(code, db);
  if (!referrerId || referrerId === input.referredId) return false;
  const { error } = await db.from("referrals").insert({
    referrer_id: referrerId,
    code,
    referred_id: input.referredId,
    status: "joined",
    stripe_checkout_session_id: input.checkoutSessionId,
  });
  return !error;
}

export type RewardOutcome = "rewarded" | "none" | "limit" | "no_subscription";

/**
 * Primeiro pagamento da amiga (fim do mês grátis): quem a convidou ganha 1 mês grátis, como
 * crédito no Stripe igual ao preço mensal (serve para o plano mensal e para o anual).
 */
export async function rewardReferrer(referredId: string, stripe: Stripe, db: SupabaseClient = createServiceClient()): Promise<RewardOutcome> {
  const { data: referral } = await db.from("referrals").select("id, referrer_id, status").eq("referred_id", referredId).maybeSingle();
  if (!referral || referral.status !== "joined") return "none";

  const { count } = await db.from("referrals").select("id", { count: "exact", head: true }).eq("referrer_id", referral.referrer_id).eq("status", "rewarded");
  if ((count ?? 0) >= maxReferralRewards()) return "limit";

  const [{ data: sub }, { data: profile }] = await Promise.all([
    db.from("subscriptions").select("stripe_customer_id, stripe_subscription_id, status").eq("user_id", referral.referrer_id).maybeSingle(),
    db.from("profiles").select("locale").eq("id", referral.referrer_id).maybeSingle(),
  ]);
  if (!sub?.stripe_customer_id || !sub.stripe_subscription_id || !["active", "trialing", "past_due"].includes(sub.status)) return "no_subscription";

  // Reservar primeiro (só um pedido ganha), depois creditar no Stripe com chave de idempotência.
  const { data: claimed } = await db.from("referrals").update({ status: "rewarded", rewarded_at: new Date().toISOString() }).eq("id", referral.id).eq("status", "joined").select("id").maybeSingle();
  if (!claimed) return "none";

  const stripeSub = await stripe.subscriptions.retrieve(sub.stripe_subscription_id);
  const currency = stripeSub.currency.toUpperCase();
  const prices = getPrices((profile?.locale ?? "pt-PT") as Locale);
  const monthly = [prices.monthly, getPrices("pt-PT").monthly, getPrices("pt-BR").monthly].find((p) => p.currency === currency) ?? prices.monthly;
  try {
    await stripe.customers.createBalanceTransaction(
      sub.stripe_customer_id,
      { amount: -monthly.amountCents, currency: currency.toLowerCase(), description: "NutriPhase: 1 mês grátis por convidar uma amiga" },
      { idempotencyKey: `referral-reward-${referral.id}` },
    );
  } catch (error) {
    // Devolver ao estado anterior para o Stripe voltar a tentar (o webhook responde 500).
    await db.from("referrals").update({ status: "joined", rewarded_at: null }).eq("id", referral.id);
    throw error;
  }
  await db.from("referrals").update({ reward_cents: monthly.amountCents, reward_currency: currency }).eq("id", referral.id);
  return "rewarded";
}

export interface ReferralSummary {
  code: string | null;
  joined: number;
  rewarded: number;
}

export async function referralSummary(userId: string): Promise<ReferralSummary> {
  const db = createServiceClient();
  const [code, { data: rows }] = await Promise.all([
    getOrCreateReferralCode(userId, db),
    db.from("referrals").select("status").eq("referrer_id", userId),
  ]);
  const list = (rows ?? []) as { status: string }[];
  return { code, joined: list.length, rewarded: list.filter((r) => r.status === "rewarded").length };
}
