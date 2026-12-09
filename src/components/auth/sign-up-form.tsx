"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/form-message";
import { signUp, type AuthFormState } from "@/app/[locale]/(auth)/actions";
import { CheckEmail, Field, PasswordField } from "./fields";

export function maxBirthDate() {
  const d = new Date();
  d.setFullYear(d.getFullYear() - 18);
  return d.toISOString().slice(0, 10);
}

export function SignUpForm() {
  const t = useTranslations("Auth");
  const [state, action, pending] = useActionState<AuthFormState, FormData>(signUp, {});

  if (state.sentTo) return <CheckEmail email={state.sentTo} />;

  return (
    <form action={action} className="flex flex-col gap-5" noValidate>
      <FormMessage>{state.error ? t(`errors.${state.error}`) : null}</FormMessage>
      <Field label={t("name")} name="name" autoComplete="given-name" required placeholder={t("namePlaceholder")} />
      <Field
        label={t("birthDate")}
        hint={t("birthDateHint")}
        name="birthDate"
        type="date"
        autoComplete="bday"
        required
        min="1900-01-01"
        max={maxBirthDate()}
      />
      <Field label={t("email")} name="email" type="email" autoComplete="email" inputMode="email" required placeholder={t("emailPlaceholder")} />
      <PasswordField label={t("password")} hint={t("passwordHint")} autoComplete="new-password" />
      <div className="flex flex-col gap-1">
        <label className="flex min-h-touch items-start gap-3">
          <input type="checkbox" name="terms" required className="mt-1 size-6 shrink-0 accent-primary" />
          <span>{t("acceptTerms")}</span>
        </label>
        <div className="flex flex-wrap gap-x-6 pl-9">
          <Link href="/termos" className="inline-flex min-h-touch items-center font-semibold text-primary underline underline-offset-4">
            {t("terms")}
          </Link>
          <Link href="/privacidade" className="inline-flex min-h-touch items-center font-semibold text-primary underline underline-offset-4">
            {t("privacy")}
          </Link>
        </div>
      </div>
      <p className="text-muted">{t("disclaimer")}</p>
      <Button type="submit" size="full" disabled={pending}>
        {t("signUp")}
      </Button>
    </form>
  );
}
