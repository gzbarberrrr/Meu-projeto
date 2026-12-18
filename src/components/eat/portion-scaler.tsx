"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Minus, Plus } from "lucide-react";
import { formatDecimal } from "@/lib/format";
import { scaleQuantity } from "@/lib/plans/portions";

interface Ingredient {
  name: string;
  quantity: number | null;
  unit: string | null;
}

const MAX = 8;

/** Ingredientes da receita para quantas pessoas ela quiser (começa pelas pessoas da casa). */
export function PortionScaler({
  ingredients,
  baseServings,
  initialPeople,
  scalable,
  unitLabels,
}: {
  ingredients: Ingredient[];
  baseServings: number;
  initialPeople: number;
  scalable: boolean;
  unitLabels: Record<string, string>;
}) {
  const t = useTranslations("Household");
  const ts = useTranslations("Shopping");
  const locale = useLocale();
  const [people, setPeople] = useState(scalable ? Math.min(MAX, Math.max(1, initialPeople)) : baseServings);

  return (
    <div className="flex flex-col gap-3">
      {scalable ? (
        <div className="flex flex-wrap items-center gap-3" role="group" aria-label={t("scalerLabel")}>
          <span className="font-semibold">{t("cookFor")}</span>
          <button
            type="button"
            onClick={() => setPeople((p) => Math.max(1, p - 1))}
            disabled={people <= 1}
            aria-label={t("less")}
            className="flex size-12 items-center justify-center rounded-full border border-border text-primary disabled:opacity-40"
          >
            <Minus className="size-5" aria-hidden />
          </button>
          <output aria-live="polite" className="min-w-24 text-center text-lg font-semibold">
            {t("people", { count: people })}
          </output>
          <button
            type="button"
            onClick={() => setPeople((p) => Math.min(MAX, p + 1))}
            disabled={people >= MAX}
            aria-label={t("more")}
            className="flex size-12 items-center justify-center rounded-full border border-border text-primary disabled:opacity-40"
          >
            <Plus className="size-5" aria-hidden />
          </button>
        </div>
      ) : null}
      <ul className="flex flex-col divide-y divide-border rounded-2xl border border-border bg-surface">
        {ingredients.map((i, idx) => {
          const q = scaleQuantity(i.quantity, i.unit, baseServings, people);
          return (
            <li key={idx} className="flex justify-between gap-4 px-4 py-3">
              <span>{i.name}</span>
              <span className="text-muted">{q == null ? ts("toTaste") : `${formatDecimal(q, locale)}${i.unit ? ` ${unitLabels[i.unit] ?? i.unit}` : ""}`}</span>
            </li>
          );
        })}
      </ul>
      {scalable && people > baseServings ? <p className="text-muted">{t("scaledNote")}</p> : null}
    </div>
  );
}
