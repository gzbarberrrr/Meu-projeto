import { defineRouting } from "next-intl/routing";

export const locales = ["pt-PT", "pt-BR", "en", "fr", "it", "es"] as const;
export type Locale = (typeof locales)[number];

export const routing = defineRouting({
  locales,
  defaultLocale: "pt-PT",
  // pt-PT sem prefixo (/quiz); os outros com prefixo (/pt-BR/quiz, /en/quiz, /fr/quiz…).
  localePrefix: "as-needed",
  // Deteção automática pelo idioma do dispositivo (Accept-Language) + cookie NEXT_LOCALE.
  localeDetection: true,
});
