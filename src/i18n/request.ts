import { getRequestConfig } from "next-intl/server";
import { hasLocale } from "next-intl";
import { routing } from "./routing";

export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale;
  const locale = hasLocale(routing.locales, requested) ? requested : routing.defaultLocale;

  return {
    locale,
    messages: (await import(`../../messages/${locale}.json`)).default,
    timeZone: locale === "pt-BR" ? "America/Sao_Paulo" : "Europe/Lisbon",
    formats: {
      dateTime: { short: { day: "2-digit", month: "2-digit", year: "numeric" } },
      number: { kcal: { maximumFractionDigits: 0 } },
    },
  };
});
