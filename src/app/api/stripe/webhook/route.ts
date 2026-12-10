import { NextResponse, type NextRequest } from "next/server";
import type Stripe from "stripe";
import { createServiceClient } from "@/lib/supabase/server";
import { captureServer } from "@/lib/analytics/server";
import { getStripe } from "@/server/billing/stripe";
import { provisionCheckout } from "@/server/billing/provision";
import { syncSubscription } from "@/server/billing/subscriptions";
import { rewardReferrer } from "@/server/referrals";
import { getQuizSession } from "@/server/quiz/sessions";

/** Consentimento de analítica e id anónimo, a partir da sessão do quiz ligada ao pagamento. */
async function analyticsTarget(quizSessionId: string | undefined | null) {
  const quiz = quizSessionId ? await getQuizSession(quizSessionId) : null;
  return { id: quiz?.id ?? null, consented: quiz?.consents.analytics?.granted === true };
}

export async function POST(request: NextRequest) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const signature = request.headers.get("stripe-signature");
  if (!secret || !signature) return NextResponse.json({ error: "sem assinatura" }, { status: 400 });

  let event: Stripe.Event;
  try {
    event = getStripe().webhooks.constructEvent(await request.text(), signature, secret);
  } catch {
    return NextResponse.json({ error: "assinatura inválida" }, { status: 400 });
  }

  const db = createServiceClient();
  const { data: seen } = await db.from("stripe_events").select("id").eq("id", event.id).maybeSingle();
  if (seen) return NextResponse.json({ received: true, duplicate: true });

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object;
        if (session.mode !== "subscription") break;
        const result = await provisionCheckout(session.id);
        const target = await analyticsTarget(result.quizSessionId);
        const trialing = result.subscription.status === "trialing";
        await captureServer(target.id, trialing ? "trial_start" : "subscription_start", { plan: session.metadata?.plan, ...pickUtm(session.metadata) }, target.consented);
        break;
      }
      case "customer.subscription.created":
      case "customer.subscription.updated":
      case "customer.subscription.deleted": {
        const sub = event.data.object;
        await syncSubscription(sub);
        const previous = (event.data.previous_attributes ?? {}) as Partial<Stripe.Subscription>;
        const target = await analyticsTarget(sub.metadata?.quiz_session_id);
        if (event.type === "customer.subscription.updated" && previous.status === "trialing" && sub.status === "active") {
          await captureServer(target.id, "subscription_start", { after_trial: true }, target.consented);
        }
        if (event.type === "customer.subscription.deleted" || (previous.cancel_at_period_end === false && sub.cancel_at_period_end)) {
          await captureServer(target.id, "subscription_cancel", {}, target.consented);
        }
        break;
      }
      case "invoice.paid": {
        // Primeiro pagamento a sério de uma amiga convidada: quem a convidou ganha 1 mês grátis.
        const invoice = event.data.object;
        if (invoice.amount_paid <= 0 || !invoice.customer) break;
        const customer = typeof invoice.customer === "string" ? invoice.customer : invoice.customer.id;
        const { data: owner } = await db.from("subscriptions").select("user_id").eq("stripe_customer_id", customer).maybeSingle();
        if (owner) await rewardReferrer(owner.user_id, getStripe(), db);
        break;
      }
      default:
        break;
    }
  } catch (error) {
    console.error(`[stripe] falha a tratar ${event.type}`, error);
    // 500: o Stripe volta a tentar mais tarde.
    return NextResponse.json({ error: "falha" }, { status: 500 });
  }

  await db.from("stripe_events").insert({ id: event.id, type: event.type });
  return NextResponse.json({ received: true });
}

function pickUtm(meta: Stripe.Metadata | null | undefined) {
  return { utm_source: meta?.utm_source, utm_medium: meta?.utm_medium, utm_campaign: meta?.utm_campaign };
}
