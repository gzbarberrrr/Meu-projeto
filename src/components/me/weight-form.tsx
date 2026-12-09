"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/form-message";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RedFlagNotice } from "@/components/checkin/red-flag-notice";
import { addWeight, type WeightFormState } from "@/server/app/me";

export function WeightForm({ today }: { today: string }) {
  const t = useTranslations("Me");
  const [state, action, pending] = useActionState<WeightFormState, FormData>(addWeight, null);
  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-2">
          <Label htmlFor="w-kg">{t("weight")}</Label>
          <Input id="w-kg" name="weight_kg" inputMode="decimal" autoComplete="off" />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="w-waist">{t("waist")}</Label>
          <Input id="w-waist" name="waist_cm" inputMode="decimal" autoComplete="off" />
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="w-date">{t("weightDate")}</Label>
        <Input id="w-date" name="date" type="date" defaultValue={today} max={today} className="max-w-56" />
      </div>
      <FormMessage>{state?.error ? t(`weightErrors.${state.error}`) : null}</FormMessage>
      {state?.ok ? (
        <p role="status" className="font-semibold text-success-ink">
          {t("weightSaved")}
        </p>
      ) : null}
      {state?.unexplainedLoss ? <RedFlagNotice flags={["unexplained_weight_loss"]} /> : null}
      <Button type="submit" variant="outline" disabled={pending}>
        {t("addWeight")}
      </Button>
    </form>
  );
}
