"use client";

import { useLocale, useTranslations } from "next-intl";
import { useTransition } from "react";
import { usePathname, useRouter } from "@/i18n/navigation";
import { routing, type Locale } from "@/i18n/routing";

export function LocaleSwitcher({ persist }: { persist?: (locale: string) => Promise<unknown> }) {
  const t = useTranslations("Locale");
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();

  return (
    <label className="flex items-center gap-3">
      <span className="font-semibold">{t("label")}</span>
      <select
        className="min-h-touch rounded-lg border-2 border-border bg-surface px-3 text-base text-foreground"
        value={locale}
        disabled={pending}
        onChange={(e) =>
          startTransition(async () => {
            const next = e.target.value as Locale;
            if (persist) await persist(next);
            router.replace(pathname, { locale: next });
          })
        }
      >
        {routing.locales.map((l) => (
          <option key={l} value={l}>
            {t(l)}
          </option>
        ))}
      </select>
    </label>
  );
}
