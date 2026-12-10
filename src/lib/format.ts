import { intlLocale } from "@/i18n/locales";

/** Formatação local de números, dinheiro e datas (1.750 kcal; 39,99 €; 25/02/2027). */
export function formatMoney(cents: number, currency: string, locale: string) {
  return new Intl.NumberFormat(intlLocale(locale), { style: "currency", currency }).format(cents / 100);
}

export function formatNumber(value: number, locale: string) {
  // pt-PT não agrupa números de 4 algarismos por omissão; a especificação pede "1.750".
  return new Intl.NumberFormat(locale === "pt-PT" ? "pt-BR" : intlLocale(locale), { maximumFractionDigits: 0 }).format(value);
}

export function formatDate(date: Date, locale: string) {
  return new Intl.DateTimeFormat(intlLocale(locale), { day: "2-digit", month: "2-digit", year: "numeric" }).format(date);
}

/** Dia (AAAA-MM-DD) por extenso curto: "9 de dezembro". Sem conversões de fuso. */
export function formatIsoDay(isoDate: string, locale: string) {
  return new Intl.DateTimeFormat(intlLocale(locale), { day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(`${isoDate}T12:00:00Z`));
}

/** Dia numérico: "09/12/2026". */
export function formatIsoDate(isoDate: string, locale: string) {
  return new Intl.DateTimeFormat(intlLocale(locale), { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "UTC" }).format(new Date(`${isoDate}T12:00:00Z`));
}

/** Mês por extenso: "dezembro de 2026". */
export function formatMonth(month: string, locale: string) {
  return new Intl.DateTimeFormat(intlLocale(locale), { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${month}-15T12:00:00Z`));
}

export function formatDecimal(value: number, locale: string, digits = 1) {
  return new Intl.NumberFormat(intlLocale(locale), { maximumFractionDigits: digits, minimumFractionDigits: 0 }).format(value);
}
