import { getRequestConfig } from "next-intl/server";
import { hasLocale } from "next-intl";
import { routing } from "./routing";
import { LOCALE_META } from "./locales";

export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale;
  const locale = hasLocale(routing.locales, requested) ? requested : routing.defaultLocale;

  return {
    locale,
    messages: (await import(`../../messages/${locale}.json`)).default,
    timeZone: LOCALE_META[locale].timezone,
    formats: {
      dateTime: { short: { day: "2-digit", month: "2-digit", year: "numeric" } },
      number: { kcal: { maximumFractionDigits: 0 } },
    },
  };
});
