"use client";

import { COUNTRIES } from "@/i18n/locales";
import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/form-message";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { updateProfile, type MeFormState } from "@/server/app/me";
import type { AppProfile } from "@/server/app/profile";
import { SYMPTOMS } from "@/lib/quiz/definition";

const PHASES = ["perimenopause", "menopause", "postmenopause", "surgical_or_treatment", "unknown"] as const;
const HRT = ["yes", "no", "considering", "prefer_not_to_say"] as const;
const GOALS = ["lose_weight", "more_energy", "sleep_better", "strength_and_bones", "manage_symptoms"] as const;
const ACTIVITY = ["sedentary", "light", "moderate", "active", "very_active"] as const;
const STRENGTH = ["never", "sometimes", "regularly"] as const;
const LIMITATIONS = ["knees", "back", "shoulders", "pelvic_floor"] as const;
const RESTRICTIONS = ["vegetarian", "lactose_free", "gluten_free", "fish_free"] as const;
const COOKING = ["min_15", "min_30", "enjoys_cooking"] as const;

const selectCls = "min-h-touch w-full rounded-lg border-2 border-border bg-surface px-3 text-lg text-foreground aria-[invalid=true]:border-secondary-ink";

export function ProfileForm({ profile, weightLossAllowed, maxBirthDate }: { profile: AppProfile; weightLossAllowed: boolean; maxBirthDate: string }) {
  const t = useTranslations("Me");
  const tp = useTranslations("Phase");
  const tq = useTranslations("Quiz");
  const [state, action, pending] = useActionState<MeFormState, FormData>(updateProfile, null);
  const bad = (f: string) => state?.fields?.includes(f) || undefined;

  const select = (name: keyof AppProfile, label: string, options: readonly string[], text: (o: string) => string, disabledOption?: (o: string) => boolean) => (
    <div className="flex flex-col gap-2">
      <Label htmlFor={`me-${name}`}>{label}</Label>
      <select id={`me-${name}`} name={name} defaultValue={(profile[name] as string) ?? ""} required aria-invalid={bad(name)} className={selectCls}>
        <option value="" disabled>
          —
        </option>
        {options.map((o) => (
          <option key={o} value={o} disabled={disabledOption?.(o)}>
            {text(o)}
          </option>
        ))}
      </select>
    </div>
  );

  const checks = (name: "limitations" | "restrictions" | "symptoms", label: string, options: readonly string[], text: (o: string) => string) => (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-1 font-semibold">{label}</legend>
      {options.map((o) => (
        <label key={o} className="flex min-h-touch items-center gap-3">
          <input type="checkbox" name={name} value={o} defaultChecked={profile[name].includes(o)} className="size-6 accent-primary" />
          {text(o)}
        </label>
      ))}
    </fieldset>
  );

  return (
    <form action={action} className="flex flex-col gap-5" noValidate>
      <div className="flex flex-col gap-2">
        <Label htmlFor="me-name">{t("name")}</Label>
        <Input id="me-name" name="name" defaultValue={profile.name ?? ""} autoComplete="given-name" required maxLength={60} aria-invalid={bad("name")} />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="me-birth">{t("birthDate")}</Label>
        <Input id="me-birth" name="birth_date" type="date" defaultValue={profile.birth_date ?? ""} max={maxBirthDate} required aria-invalid={bad("birth_date")} />
      </div>
      {select("country", t("country"), COUNTRIES, (o) => t(`countries.${o}`))}
      {select("phase", t("phase"), PHASES, (o) => tp(o))}
      {select("hrt", t("hrt"), HRT, (o) => t(`hrtOptions.${o}`))}
      {select("goal", t("goal"), GOALS, (o) => t(`goals.${o}`), (o) => o === "lose_weight" && !weightLossAllowed)}
      {!weightLossAllowed ? <p className="text-muted">{t("goalBlocked")}</p> : null}
      <div className="flex flex-col gap-2">
        <Label htmlFor="me-height">{t("height")}</Label>
        <Input id="me-height" name="height_cm" inputMode="numeric" defaultValue={profile.height_cm ?? ""} required aria-invalid={bad("height_cm")} className="max-w-40" />
      </div>
      {select("activity_level", t("activity"), ACTIVITY, (o) => t(`activityOptions.${o}`))}
      {select("strength_experience", t("strength"), STRENGTH, (o) => t(`strengthOptions.${o}`))}
      {checks("symptoms", t("symptoms"), SYMPTOMS, (o) => tq(`symptom.${o}`))}
      <div className="flex flex-col gap-2">
        <Label htmlFor="me-main_symptom">{t("mainSymptom")}</Label>
        <select id="me-main_symptom" name="main_symptom" defaultValue={profile.main_symptom ?? ""} aria-describedby="me-main-hint" className={selectCls}>
          <option value="">{t("mainSymptomNone")}</option>
          {SYMPTOMS.map((o) => (
            <option key={o} value={o}>
              {tq(`symptom.${o}`)}
            </option>
          ))}
        </select>
        <p id="me-main-hint" className="text-muted">
          {t("mainSymptomHint")}
        </p>
      </div>
      {checks("limitations", t("limitations"), LIMITATIONS, (o) => t(`limitationOptions.${o}`))}
      {checks("restrictions", t("restrictions"), RESTRICTIONS, (o) => t(`restrictionOptions.${o}`))}
      <div className="flex flex-col gap-2">
        <Label htmlFor="me-avoid">{t("foodsToAvoid")}</Label>
        <Input id="me-avoid" name="foods_to_avoid" defaultValue={profile.foods_to_avoid.join(", ")} aria-describedby="me-avoid-hint" />
        <p id="me-avoid-hint" className="text-muted">
          {t("foodsToAvoidHint")}
        </p>
      </div>
      {select("cooking_time", t("cooking"), COOKING, (o) => t(`cookingOptions.${o}`))}
      <FormMessage>{state?.error ? t(`errors.${state.error}`) : null}</FormMessage>
      {state?.ok ? (
        <p role="status" className="font-semibold text-success-ink">
          {t(state.ok)}
        </p>
      ) : null}
      <Button type="submit" size="full" disabled={pending}>
        {t("save")}
      </Button>
    </form>
  );
}
