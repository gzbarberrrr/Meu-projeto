"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/form-message";
import {
  completeProfile,
  requestPasswordReset,
  updatePassword,
  type AuthFormState,
} from "@/app/[locale]/(auth)/actions";
import { CheckEmail, Field, PasswordField } from "./fields";
import { maxBirthDate } from "./sign-up-form";

export function ResetPasswordForm() {
  const t = useTranslations("Auth");
  const [state, action, pending] = useActionState<AuthFormState, FormData>(requestPasswordReset, {});
  if (state.sentTo) return <CheckEmail email={state.sentTo} />;
  return (
    <form action={action} className="flex flex-col gap-5" noValidate>
      <FormMessage>{state.error ? t(`errors.${state.error}`) : null}</FormMessage>
      <Field label={t("email")} name="email" type="email" autoComplete="email" inputMode="email" required placeholder={t("emailPlaceholder")} />
      <Button type="submit" size="full" disabled={pending}>
        {t("resetSend")}
      </Button>
    </form>
  );
}

export function NewPasswordForm() {
  const t = useTranslations("Auth");
  const tc = useTranslations("Common");
  const [state, action, pending] = useActionState<AuthFormState, FormData>(updatePassword, {});
  if (state.done) {
    return (
      <div className="flex flex-col gap-5">
        <FormMessage tone="success">{t("passwordUpdated")}</FormMessage>
        <Button asChild size="full">
          <Link href="/hoje">{tc("continue")}</Link>
        </Button>
      </div>
    );
  }
  return (
    <form action={action} className="flex flex-col gap-5" noValidate>
      <FormMessage>{state.error ? t(`errors.${state.error}`) : null}</FormMessage>
      <PasswordField label={t("password")} hint={t("passwordHint")} autoComplete="new-password" />
      <Button type="submit" size="full" disabled={pending}>
        {t("newPasswordSave")}
      </Button>
    </form>
  );
}

export function CompleteProfileForm({ defaultName }: { defaultName?: string }) {
  const t = useTranslations("Auth");
  const tc = useTranslations("Common");
  const [state, action, pending] = useActionState<AuthFormState, FormData>(completeProfile, {});
  return (
    <form action={action} className="flex flex-col gap-5" noValidate>
      <FormMessage>{state.error ? t(`errors.${state.error}`) : null}</FormMessage>
      <Field label={t("name")} name="name" autoComplete="given-name" required defaultValue={defaultName} placeholder={t("namePlaceholder")} />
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
      <p className="text-muted">
        {t("acceptTerms")}{" "}
        <Link href="/termos" className="inline-flex min-h-touch items-center font-semibold text-primary underline underline-offset-4">
          {t("terms")}
        </Link>
        {"  "}
        <Link href="/privacidade" className="inline-flex min-h-touch items-center font-semibold text-primary underline underline-offset-4">
          {t("privacy")}
        </Link>
      </p>
      <Button type="submit" size="full" disabled={pending}>
        {tc("continue")}
      </Button>
    </form>
  );
}
