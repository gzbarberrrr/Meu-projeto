"use client";

import { useActionState, useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/form-message";
import { sendMagicLink, signInWithPassword, type AuthFormState } from "@/app/[locale]/(auth)/actions";
import type { AuthErrorKey } from "@/lib/auth/schemas";
import { CheckEmail, Field, PasswordField } from "./fields";

export function SignInForm({ next, initialError }: { next?: string; initialError?: AuthErrorKey }) {
  const t = useTranslations("Auth");
  const [mode, setMode] = useState<"password" | "magic">("password");
  const [pwState, pwAction, pwPending] = useActionState<AuthFormState, FormData>(signInWithPassword, {
    error: initialError,
  });
  const [mlState, mlAction, mlPending] = useActionState<AuthFormState, FormData>(sendMagicLink, {});

  if (mlState.sentTo) return <CheckEmail email={mlState.sentTo} />;

  const state = mode === "password" ? pwState : mlState;
  return (
    <div className="flex flex-col gap-5">
      <FormMessage>{state.error ? t(`errors.${state.error}`) : null}</FormMessage>
      <form action={mode === "password" ? pwAction : mlAction} className="flex flex-col gap-5" noValidate>
        {next ? <input type="hidden" name="next" value={next} /> : null}
        <Field label={t("email")} name="email" type="email" autoComplete="email" inputMode="email" required placeholder={t("emailPlaceholder")} />
        {mode === "password" ? (
          <>
            <PasswordField label={t("password")} autoComplete="current-password" />
            <Button type="submit" size="full" disabled={pwPending}>
              {t("signIn")}
            </Button>
            <Link href="/recuperar" className="inline-flex min-h-touch items-center self-start font-semibold text-primary underline underline-offset-4">
              {t("forgotPassword")}
            </Link>
          </>
        ) : (
          <>
            <p className="text-muted">{t("magicLinkHint")}</p>
            <Button type="submit" size="full" disabled={mlPending}>
              {t("magicLink")}
            </Button>
          </>
        )}
      </form>
      <Button
        type="button"
        variant="ghost"
        size="full"
        onClick={() => setMode((m) => (m === "password" ? "magic" : "password"))}
      >
        {mode === "password" ? t("useMagicLink") : t("usePassword")}
      </Button>
    </div>
  );
}
