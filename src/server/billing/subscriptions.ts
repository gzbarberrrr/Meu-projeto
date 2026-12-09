import "server-only";
import type Stripe from "stripe";
import { createServiceClient } from "@/lib/supabase/server";

const toIso = (s: number | null | undefined) => (s ? new Date(s * 1000).toISOString() : null);

/** Converte uma subscrição do Stripe na nossa linha de `subscriptions`. */
export function subscriptionRow(sub: Stripe.Subscription) {
  const items = sub.items?.data ?? [];
  const ends = items.map((it) => it.current_period_end).filter((n): n is number => typeof n === "number" && n > 0);
  const periodEnd = ends.length ? Math.max(...ends) : null;
  const interval = items[0]?.price?.recurring?.interval;
  return {
    stripe_customer_id: typeof sub.customer === "string" ? sub.customer : sub.customer.id,
    stripe_subscription_id: sub.id,
    status: sub.status,
    plan: interval === "year" ? ("annual" as const) : interval === "month" ? ("monthly" as const) : null,
    current_period_end: toIso(periodEnd),
    trial_end: toIso(sub.trial_end),
    in_trial: sub.status === "trialing",
    cancel_at_period_end: sub.cancel_at_period_end,
  };
}

export async function upsertSubscriptionForUser(userId: string, sub: Stripe.Subscription) {
  const { error } = await createServiceClient()
    .from("subscriptions")
    .upsert({ user_id: userId, ...subscriptionRow(sub) }, { onConflict: "user_id" });
  if (error) throw new Error(`Falha a guardar a subscrição: ${error.message}`);
}

/** Atualiza a subscrição já ligada a uma conta (eventos do Stripe). Devolve o id da utilizadora. */
export async function syncSubscription(sub: Stripe.Subscription): Promise<string | null> {
  const row = subscriptionRow(sub);
  const db = createServiceClient();
  const { data } = await db
    .from("subscriptions")
    .select("user_id")
    .or(`stripe_subscription_id.eq.${row.stripe_subscription_id},stripe_customer_id.eq.${row.stripe_customer_id}`)
    .limit(1)
    .maybeSingle();
  // Ainda sem conta ligada: o checkout.session.completed trata disso.
  if (!data) return null;
  await upsertSubscriptionForUser(data.user_id, sub);
  return data.user_id;
}
