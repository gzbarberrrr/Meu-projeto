"use client";

import { useActionState, useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/form-message";
import { cn } from "@/lib/utils";
import { track } from "@/lib/analytics/client";
import { startCheckout, type CheckoutState } from "@/server/billing/checkout";

export interface PlanCard {
  plan: "annual" | "monthly";
  title: string;
  price: string;
  note?: string;
  badge?: string;
}

export function PlansForm({ cards, sessionId, offer }: { cards: PlanCard[]; sessionId?: string; offer?: string }) {
  const t = useTranslations("Plans");
  const [plan, setPlan] = useState<"annual" | "monthly">("annual");
  const [state, action, pending] = useActionState<CheckoutState, FormData>(startCheckout, {});

  return (
    <form action={action} onSubmit={() => track("checkout_start", { plan })} className="flex flex-col gap-5">
      <FormMessage>{state.error ? t(`errors.${state.error}`) : null}</FormMessage>
      {state.error === "alreadySubscribed" ? (
        <Button asChild size="full">
          <Link href="/entrar?seguinte=/hoje">{t("signInToApp")}</Link>
        </Button>
      ) : null}
      {sessionId ? <input type="hidden" name="s" value={sessionId} /> : null}
      {offer ? <input type="hidden" name="oferta" value={offer} /> : null}
      <fieldset className="flex flex-col gap-4">
        <legend className="sr-only">{t("planLabel")}</legend>
        {cards.map((c) => (
          <label
            key={c.plan}
            className={cn(
              "relative flex min-h-touch cursor-pointer items-start gap-4 rounded-xl border-2 bg-surface p-5",
              plan === c.plan ? "border-primary bg-primary/5" : "border-border",
            )}
          >
            <input
              type="radio"
              name="plan"
              value={c.plan}
              checked={plan === c.plan}
              onChange={() => setPlan(c.plan)}
              className="mt-1 size-6 shrink-0 accent-primary"
            />
            <span className="flex flex-1 flex-col gap-1">
              <span className="flex flex-wrap items-center gap-2">
                <span className="text-xl font-semibold">{c.title}</span>
                {c.badge ? <span className="rounded-full bg-primary px-3 py-0.5 font-semibold text-primary-foreground">{c.badge}</span> : null}
              </span>
              <span className="text-lg">{c.price}</span>
              {c.note ? <span className="text-muted">{c.note}</span> : null}
            </span>
          </label>
        ))}
      </fieldset>
      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        {t("cta")}
      </Button>
    </form>
  );
}
