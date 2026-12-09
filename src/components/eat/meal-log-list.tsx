"use client";

import { useState, useTransition } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Trash2 } from "lucide-react";
import { deleteMealLog } from "@/server/app/meals";

export interface MealLogItem {
  id: number;
  source: "photo" | "manual";
  mealType: string | null;
  foods: string[];
  kcal: number | null;
  proteinG: number | null;
}

/** Refeições registadas fora do plano num dia, com a opção de apagar. */
export function MealLogList({ items, hideCalories }: { items: MealLogItem[]; hideCalories: boolean }) {
  const t = useTranslations("MealLog");
  const tm = useTranslations("DayPlan.meal");
  const locale = useLocale();
  const [list, setList] = useState(items);
  const [pending, start] = useTransition();
  const fmt = (v: number) => new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(v);
  if (!list.length) return null;
  return (
    <ul className="flex flex-col divide-y divide-border">
      {list.map((m) => (
        <li key={m.id} className="flex items-center justify-between gap-2 py-2">
          <div className="flex flex-col">
            <span className="font-semibold">
              {m.mealType ? tm(m.mealType as never) : t("mealTypeNone")} · {t(`logSource.${m.source}`)}
            </span>
            <span>{m.foods.join(", ")}</span>
            <span className="text-muted">
              {[!hideCalories && m.kcal != null ? `${fmt(m.kcal)} kcal` : null, m.proteinG != null ? `${fmt(m.proteinG)} g` : null].filter(Boolean).join(" · ")}
            </span>
          </div>
          <button
            type="button"
            aria-label={t("deleteLog")}
            disabled={pending}
            onClick={() =>
              start(async () => {
                if ((await deleteMealLog(m.id)).ok) setList((l) => l.filter((x) => x.id !== m.id));
              })
            }
            className="inline-flex size-12 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-primary/10 hover:text-foreground"
          >
            <Trash2 className="size-5" aria-hidden />
          </button>
        </li>
      ))}
    </ul>
  );
}
