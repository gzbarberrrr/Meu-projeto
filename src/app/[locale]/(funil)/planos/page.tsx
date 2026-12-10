import { getTranslations, setRequestLocale } from "next-intl/server";
import { CheckCircle2, ShieldCheck, Bell } from "lucide-react";
import { getFirstWeekPrice, getPrices, getTrialMode, GUARANTEE_DAYS } from "@/config/pricing";
import { formatDate, formatMoney } from "@/lib/format";
import { TrackOnMount } from "@/components/analytics/track-on-mount";
import { PlansForm, type PlanCard } from "@/components/funnel/plans-form";
import { isUuid } from "@/server/quiz/sessions";
import { readOfferToken } from "@/server/security/tokens";
import type { Locale } from "@/i18n/routing";
import { cookies } from "next/headers";
import { Gift } from "lucide-react";
import { REFERRAL_COOKIE } from "@/lib/referrals/code";
import { canUseServerStorage } from "@/server/quiz/sessions";
import { referrerOf } from "@/server/referrals";
import { getCurrentUser, hasActiveSubscription } from "@/lib/auth/session";
import { redirect } from "@/i18n/navigation";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const t = await getTranslations("Plans");
  return { title: t("metaTitle"), robots: { index: false } };
}

export default async function PlansPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ s?: string; oferta?: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  // Cliente com acesso não volta a ver os planos: segue para a app.
  const { user } = await getCurrentUser();
  if (user && (await hasActiveSubscription())) redirect({ href: "/hoje", locale });
  const { s, oferta } = await searchParams;
  const t = await getTranslations("Plans");
  const prices = getPrices(locale as Locale);
  // Convite de uma amiga válido: 1 mês grátis em vez do período normal (o pagamento confirma de novo).
  const referralCookie = (await cookies()).get(REFERRAL_COOKIE)?.value;
  const invited = Boolean(referralCookie && canUseServerStorage() && (await referrerOf(referralCookie)));
  const mode = invited ? "referral" : getTrialMode();
  const money = (cents: number) => formatMoney(cents, prices.annual.currency, locale);
  const firstWeek = money(getFirstWeekPrice().amountCents);
  const sessionId = isUuid(s) ? s : undefined;
  const offer = sessionId ? readOfferToken(sessionId, oferta) : null;

  const annualPrice = t("perYear", { price: money(prices.annual.amountCents) });
  const monthlyPrice = t("perMonth", { price: money(prices.monthly.amountCents) });
  const trial = t(`trial.${mode}`, { price: firstWeek });

  const cards: PlanCard[] = [
    {
      plan: "annual",
      title: t("annual"),
      badge: t("bestValue"),
      price: `${trial} · ${t(`trialThen.${mode}`, { price: annualPrice })}`,
      note: t("annualEquivalent", { price: money(Math.round(prices.annual.amountCents / 12)) }),
    },
    { plan: "monthly", title: t("monthly"), price: `${trial} · ${t(`trialThen.${mode}`, { price: monthlyPrice })}` },
  ];
  const benefits = t.raw("benefits") as string[];

  return (
    <div className="flex flex-col gap-8">
      <TrackOnMount event="paywall_view" props={{ trial_mode: mode, offer: Boolean(offer) }} />
      <div>
        <h1 className="text-3xl font-semibold">{t("title")}</h1>
        <p className="mt-2 text-muted">{t("subtitle")}</p>
      </div>

      {invited ? (
        <p className="flex items-start gap-3 rounded-lg border-2 border-success bg-surface p-4 text-success-ink">
          <Gift className="mt-0.5 size-6 shrink-0" aria-hidden /> {t("referralBanner")}
        </p>
      ) : null}

      {offer ? <p className="rounded-lg border-2 border-success bg-surface p-4 text-success-ink">{t("offer", { date: formatDate(offer.expiresAt, locale) })}</p> : null}

      <PlansForm cards={cards} sessionId={sessionId} offer={offer ? oferta : undefined} />

      <ul className="flex flex-col gap-3">
        <li className="flex items-start gap-3">
          <Bell className="mt-0.5 size-6 shrink-0 text-primary" aria-hidden />
          <span>{mode === "first_week_1eur" ? t("reminderPaidWeek") : t("reminder")}</span>
        </li>
        <li className="flex items-start gap-3">
          <ShieldCheck className="mt-0.5 size-6 shrink-0 text-primary" aria-hidden />
          <span>{t("guarantee", { days: GUARANTEE_DAYS })}</span>
        </li>
      </ul>

      <section className="flex flex-col gap-4">
        <h2 className="text-2xl font-semibold">{t("benefitsTitle")}</h2>
        <ul className="flex flex-col gap-3">
          {benefits.map((b) => (
            <li key={b} className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 size-6 shrink-0 text-success-ink" aria-hidden />
              <span>{b}</span>
            </li>
          ))}
        </ul>
      </section>
      <p className="text-muted">{t("secure")}</p>
    </div>
  );
}
