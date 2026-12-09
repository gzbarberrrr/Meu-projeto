/** Formatação local de números, dinheiro e datas (1.750 kcal; 39,99 €; 25/02/2027). */
export function formatMoney(cents: number, currency: string, locale: string) {
  return new Intl.NumberFormat(locale, { style: "currency", currency }).format(cents / 100);
}

export function formatNumber(value: number, locale: string) {
  // pt-PT não agrupa números de 4 algarismos por omissão; a especificação pede "1.750".
  return new Intl.NumberFormat(locale === "pt-PT" ? "pt-BR" : locale, { maximumFractionDigits: 0 }).format(value);
}

export function formatDate(date: Date, locale: string) {
  return new Intl.DateTimeFormat(locale, { day: "2-digit", month: "2-digit", year: "numeric" }).format(date);
}
