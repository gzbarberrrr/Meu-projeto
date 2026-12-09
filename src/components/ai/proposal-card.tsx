"use client";

import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { ArrowRightLeft, ClipboardPlus } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { track } from "@/lib/analytics/client";
import type { Proposal } from "@/lib/ai/assistant-events";
import { swapMeal, swapWorkout } from "@/server/plans/actions";
import { addSymptomToday } from "@/server/ai/assistant/actions";

type State = "open" | "accepted" | "kept" | "failed";

/**
 * Cartão com uma proposta do assistente. Nada é gravado até ela carregar em "Trocar"/"Registar";
 * a ação do servidor volta a validar tudo antes de gravar.
 */
export function ProposalCard({ proposal }: { proposal: Proposal }) {
  const t = useTranslations("Assistant.proposal");
  const tm = useTranslations("DayPlan.meal");
  const ts = useTranslations("Checkin.symptom");
  const [state, setState] = useState<State>("open");
  const [pending, start] = useTransition();

  const accept = () =>
    start(async () => {
      const res =
        proposal.kind === "meal"
          ? await swapMeal(proposal.mealPlanId, proposal.recipeId)
          : proposal.kind === "workout"
            ? await swapWorkout(proposal.workoutPlanId, proposal.workoutId)
            : await addSymptomToday(proposal.symptom);
      setState(res.ok ? "accepted" : "failed");
      if (res.ok) track("ai_swap_accepted", { kind: proposal.kind });
    });

  const title = proposal.kind === "meal" ? t("mealTitle") : proposal.kind === "workout" ? t("workoutTitle") : t("symptomTitle");
  const Icon = proposal.kind === "symptom" ? ClipboardPlus : ArrowRightLeft;

  return (
    <section className="flex flex-col gap-3 rounded-xl border-2 border-primary bg-surface p-5" aria-label={title}>
      <h3 className="flex items-center gap-2 text-lg font-semibold">
        <Icon className="size-5 text-primary" aria-hidden /> {title}
      </h3>
      {proposal.kind === "meal" ? (
        <div className="flex flex-col gap-1">
          <p className="text-muted">{tm(proposal.mealType as never)}</p>
          <p>{t("from", { title: proposal.fromTitle })}</p>
          <p className="font-semibold">{t("to", { title: proposal.toTitle })}</p>
          <p className="text-muted">
            {t("protein", { protein: proposal.proteinG })}
            {proposal.kcal != null ? ` · ${t("kcal", { kcal: proposal.kcal })}` : ""}
          </p>
          <Link href={`/comer/receita/${proposal.recipeSlug}`} className="inline-flex min-h-touch w-fit items-center font-semibold text-primary underline underline-offset-4">
            {t("viewRecipe")}
          </Link>
        </div>
      ) : null}
      {proposal.kind === "workout" ? (
        <div className="flex flex-col gap-1">
          <p>{t("from", { title: proposal.fromTitle })}</p>
          <p className="font-semibold">{t("to", { title: proposal.toTitle })}</p>
          <p className="text-muted">{t("minutes", { minutes: proposal.minutes })}</p>
        </div>
      ) : null}
      {proposal.kind === "symptom" ? <p className="font-semibold">{t("symptom", { symptom: ts(proposal.symptom as never) })}</p> : null}
      {proposal.reason ? <p>{proposal.reason}</p> : null}

      {state === "open" ? (
        <div className="flex flex-wrap gap-3">
          <Button onClick={accept} disabled={pending}>
            {proposal.kind === "symptom" ? t("register") : t("accept")}
          </Button>
          <Button variant="outline" onClick={() => setState("kept")} disabled={pending}>
            {t("keep")}
          </Button>
        </div>
      ) : (
        <p role="status" className="font-semibold text-primary">
          {state === "accepted" ? (proposal.kind === "symptom" ? t("symptomAccepted") : t("accepted")) : state === "kept" ? t("kept") : t("failed")}
        </p>
      )}
    </section>
  );
}
