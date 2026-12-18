"use client";

import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { Minus, Plus, Users } from "lucide-react";
import { useRouter } from "@/i18n/navigation";
import { FormMessage } from "@/components/ui/form-message";
import { setHouseholdSize } from "@/server/app/household";

const MAX = 8;

/** "Cozinho para N pessoas": a lista de compras do almoço e do jantar acompanha logo. */
export function HouseholdPicker({ initial }: { initial: number }) {
  const t = useTranslations("Household");
  const router = useRouter();
  const [people, setPeople] = useState(initial);
  const [pending, start] = useTransition();
  const [failed, setFailed] = useState(false);

  function change(next: number) {
    if (next < 1 || next > MAX || pending) return;
    const before = people;
    setPeople(next);
    setFailed(false);
    start(async () => {
      const r = await setHouseholdSize(next);
      if (!r.ok) {
        setPeople(before);
        setFailed(true);
        return;
      }
      router.refresh();
    });
  }

  return (
    <div className="flex flex-col gap-2 rounded-2xl border border-border bg-surface p-4">
      <p id="household-label" className="flex items-center gap-2 font-semibold">
        <Users className="size-5 text-primary" aria-hidden /> {t("question")}
      </p>
      <div className="flex items-center gap-3" role="group" aria-labelledby="household-label">
        <button
          type="button"
          onClick={() => change(people - 1)}
          disabled={people <= 1 || pending}
          aria-label={t("less")}
          className="flex size-12 items-center justify-center rounded-full border border-border text-primary disabled:opacity-40"
        >
          <Minus className="size-5" aria-hidden />
        </button>
        <output aria-live="polite" className="min-w-24 text-center text-xl font-semibold">
          {t("people", { count: people })}
        </output>
        <button
          type="button"
          onClick={() => change(people + 1)}
          disabled={people >= MAX || pending}
          aria-label={t("more")}
          className="flex size-12 items-center justify-center rounded-full border border-border text-primary disabled:opacity-40"
        >
          <Plus className="size-5" aria-hidden />
        </button>
      </div>
      <p className="text-muted">{t("hint")}</p>
      <FormMessage>{failed ? t("error") : null}</FormMessage>
    </div>
  );
}
