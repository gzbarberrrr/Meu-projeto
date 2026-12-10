"use client";

import { Globe } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useTransition } from "react";
import { usePathname, useRouter } from "@/i18n/navigation";
import { routing, type Locale } from "@/i18n/routing";
import { LOCALE_META } from "@/i18n/locales";

/** Seletor de idioma. `compact`: só o ícone e o código (para o cabeçalho). */
export function LocaleSwitcher({ persist, compact = false }: { persist?: (locale: string) => Promise<unknown>; compact?: boolean }) {
  const t = useTranslations("Locale");
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();

  return (
    <label className="relative flex items-center gap-3">
      {compact ? <Globe className="pointer-events-none absolute left-3 size-5 text-primary" aria-hidden /> : null}
      <span className={compact ? "sr-only" : "font-semibold"}>{t("label")}</span>
      <select
        className={
          compact
            ? "min-h-touch cursor-pointer appearance-none rounded-full border-2 border-border bg-surface pl-10 pr-4 text-base font-semibold text-foreground"
            : "min-h-touch rounded-lg border-2 border-border bg-surface px-3 text-base text-foreground"
        }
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
          <option key={l} value={l} lang={l}>
            {compact ? LOCALE_META[l].short : LOCALE_META[l].native}
          </option>
        ))}
      </select>
    </label>
  );
}
