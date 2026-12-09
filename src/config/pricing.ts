import type { Locale } from "@/i18n/routing";

export type Plan = "annual" | "monthly";
export type TrialMode = "free_7_days" | "first_week_1eur";

/** Modo do período inicial (teste A/B por variável de ambiente). */
export function getTrialMode(): TrialMode {
  return process.env.TRIAL_MODE === "first_week_1eur" ? "first_week_1eur" : "free_7_days";
}

export const TRIAL_DAYS = 7;
export const GUARANTEE_DAYS = 14;

export interface PlanPrice {
  plan: Plan;
  amountCents: number;
  currency: string;
  /** Preço recorrente no Stripe. */
  stripePriceId: string | undefined;
}

const int = (v: string | undefined, fallback: number) => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? Math.round(n) : fallback;
};

/**
 * Preços mostrados e usados no pagamento. pt-BR pode ter preços próprios em reais;
 * se não estiverem configurados, usa os preços em euros.
 */
export function getPrices(locale: Locale): Record<Plan, PlanPrice> {
  const brl = locale === "pt-BR" && process.env.STRIPE_PRICE_ANNUAL_BRL && process.env.STRIPE_PRICE_MONTHLY_BRL;
  if (brl) {
    return {
      annual: { plan: "annual", amountCents: int(process.env.PRICE_ANNUAL_BRL_CENTS, 19990), currency: "BRL", stripePriceId: process.env.STRIPE_PRICE_ANNUAL_BRL },
      monthly: { plan: "monthly", amountCents: int(process.env.PRICE_MONTHLY_BRL_CENTS, 4990), currency: "BRL", stripePriceId: process.env.STRIPE_PRICE_MONTHLY_BRL },
    };
  }
  return {
    annual: { plan: "annual", amountCents: int(process.env.PRICE_ANNUAL_CENTS, 3999), currency: "EUR", stripePriceId: process.env.STRIPE_PRICE_ANNUAL },
    monthly: { plan: "monthly", amountCents: int(process.env.PRICE_MONTHLY_CENTS, 999), currency: "EUR", stripePriceId: process.env.STRIPE_PRICE_MONTHLY },
  };
}

/** Preço único da primeira semana (modo first_week_1eur). */
export function getFirstWeekPrice() {
  return { amountCents: int(process.env.PRICE_FIRST_WEEK_CENTS, 100), stripePriceId: process.env.STRIPE_PRICE_FIRST_WEEK };
}
