"use client";

import { useActionState, useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/form-message";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { deleteAccount, type DeleteState } from "@/server/app/me";
import { clearPersonalCache } from "./sign-out-button";

export function DeleteAccount() {
  const t = useTranslations("Me");
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState<DeleteState, FormData>(deleteAccount, null);
  if (!open)
    return (
      <div className="flex flex-col gap-2">
        <Button type="button" variant="outline" className="border-secondary-ink text-secondary-ink" onClick={() => setOpen(true)}>
          {t("delete")}
        </Button>
        <p className="text-muted">{t("deleteHint")}</p>
      </div>
    );
  return (
    <form action={action} onSubmit={clearPersonalCache} className="flex flex-col gap-4 rounded-2xl border-2 border-secondary-ink p-4" role="group" aria-labelledby="delete-title">
      <h3 id="delete-title" className="text-xl font-semibold">
        {t("deleteConfirmTitle")}
      </h3>
      <p>{t("deleteHint")}</p>
      <div className="flex flex-col gap-2">
        <Label htmlFor="delete-confirm">{t("deleteConfirmText")}</Label>
        <Input id="delete-confirm" name="confirm" autoComplete="off" autoCapitalize="characters" required />
      </div>
      <FormMessage>{state?.error === "server" ? t("deleteError") : state?.error === "confirm" ? t("deleteConfirmText") : null}</FormMessage>
      <div className="grid gap-3 sm:grid-cols-2">
        <Button type="button" variant="outline" onClick={() => setOpen(false)}>
          {t("deleteCancel")}
        </Button>
        <Button type="submit" disabled={pending} className="bg-secondary-ink text-background hover:bg-secondary-ink/90">
          {t("deleteConfirm")}
        </Button>
      </div>
    </form>
  );
}
