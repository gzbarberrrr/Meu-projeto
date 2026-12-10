import { NextResponse, type NextRequest } from "next/server";
import { publicEnv } from "@/lib/env";
import { asLocale, localePrefix, LOCALE_META } from "@/i18n/locales";
import type { Locale } from "@/i18n/routing";
import { createClient } from "@/lib/supabase/server";
import { getStripe, isStripeConfigured } from "@/server/billing/stripe";

/** Abre o portal do cliente do Stripe (alterar plano, cartão, cancelar, faturas). */
export async function POST(request: NextRequest) {
  const form = await request.formData().catch(() => null);
  return openPortal(request, asLocale(form?.get("locale")));
}

/** Ligação a partir do email "o teu período grátis termina…". */
export async function GET(request: NextRequest) {
  return openPortal(request, asLocale(request.nextUrl.searchParams.get("locale")));
}

async function openPortal(request: NextRequest, locale: Locale) {
  const prefix = localePrefix(locale);
  const back = new URL(`${prefix}/eu`, publicEnv.siteUrl);
  if (!isStripeConfigured()) return NextResponse.redirect(back, 303);

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) {
    const login = new URL(`${prefix}/entrar`, request.nextUrl.origin);
    login.searchParams.set("seguinte", `/api/stripe/portal?locale=${locale}`);
    return NextResponse.redirect(login, 303);
  }

  const { data: sub } = await supabase.from("subscriptions").select("stripe_customer_id").eq("user_id", auth.user.id).maybeSingle();
  if (!sub?.stripe_customer_id) return NextResponse.redirect(new URL(`${prefix}/planos`, request.nextUrl.origin), 303);

  const portal = await getStripe().billingPortal.sessions.create({
    customer: sub.stripe_customer_id,
    return_url: back.toString(),
    locale: LOCALE_META[locale].stripe,
  });
  return NextResponse.redirect(portal.url, 303);
}
