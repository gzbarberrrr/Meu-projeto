"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { publishReviewedContent, type PublishState } from "@/server/admin/content";

export function PublishContentForm() {
  const t = useTranslations("Admin.content");
  const [state, action, pending] = useActionState<PublishState, FormData>(publishReviewedContent, { ok: false });
  return (
    <form action={action} className="flex flex-col gap-4">
      <label className="flex flex-col gap-2 font-semibold">
        {t("reviewer")}
        <input name="reviewer" required minLength={3} autoComplete="off" className="min-h-12 rounded-xl border-2 border-border bg-surface px-4 font-normal" />
      </label>
      <label className="flex items-start gap-3">
        <input type="checkbox" name="confirm" required className="mt-1 size-6 accent-[var(--color-primary)]" />
        <span>{t("confirm")}</span>
      </label>
      <Button type="submit" disabled={pending}>
        {t("publish")}
      </Button>
      <p role="status" aria-live="polite">
        {state.ok ? t("done", { recipes: state.recipes ?? 0, workouts: state.workouts ?? 0 }) : state.error ? t(`error.${state.error}`) : null}
      </p>
    </form>
  );
}
