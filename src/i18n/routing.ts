import { defineRouting } from "next-intl/routing";

export const locales = ["pt-PT", "pt-BR"] as const;
export type Locale = (typeof locales)[number];

export const routing = defineRouting({
  locales,
  defaultLocale: "pt-PT",
  // pt-PT sem prefixo (/quiz); pt-BR com prefixo (/pt-BR/quiz).
  localePrefix: "as-needed",
  // Deteção automática pelo idioma do dispositivo (Accept-Language) + cookie NEXT_LOCALE.
  localeDetection: true,
});
