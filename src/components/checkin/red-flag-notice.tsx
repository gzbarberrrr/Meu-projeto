"use client";

import { useTranslations } from "next-intl";
import { HeartHandshake } from "lucide-react";
import { MENTAL_HEALTH_FLAGS, type RedFlag } from "@/lib/health/red-flags";

/** Mensagem calma a recomendar falar com um médico (secção 11). Nunca diagnostica. */
export function RedFlagNotice({ flags }: { flags: RedFlag[] }) {
  const t = useTranslations("RedFlags");
  if (!flags.length) return null;
  const mental = flags.some((f) => MENTAL_HEALTH_FLAGS.includes(f));
  return (
    <section role="alert" className="flex flex-col gap-3 rounded-2xl border-2 border-primary bg-surface p-5">
      <h2 className="flex items-center gap-2 text-xl font-semibold">
        <HeartHandshake className="size-6 text-primary" aria-hidden /> {t("title")}
      </h2>
      {flags.map((f) => (
        <p key={f}>{t(f)}</p>
      ))}
      {mental ? (
        <div className="flex flex-col gap-1">
          <h3 className="font-semibold">{t("linesTitle")}</h3>
          <p>
            <a href="tel:808242424" className="inline-flex min-h-touch items-center font-semibold text-primary underline underline-offset-4">
              {t("linePT")}
            </a>
          </p>
          <p>
            <a href="tel:188" className="inline-flex min-h-touch items-center font-semibold text-primary underline underline-offset-4">
              {t("lineBR")}
            </a>
          </p>
          <p>{t("emergency")}</p>
        </div>
      ) : null}
    </section>
  );
}
