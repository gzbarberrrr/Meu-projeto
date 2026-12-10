import { locales, routing, type Locale } from "./routing";

/** Tudo o que muda de um idioma para outro, num só sítio. */
export const LOCALE_META: Record<
  Locale,
  {
    /** Nome no próprio idioma (para o seletor). */
    native: string;
    /** Versão curta para o cabeçalho (ex.: "PT", "EN"). */
    short: string;
    /** Locale do Intl para números e datas. */
    intl: string;
    /** Idioma da página de pagamento do Stripe. */
    stripe: "pt" | "pt-BR" | "en" | "fr" | "it" | "es";
    /** Valores iniciais do perfil (a pessoa pode mudar). */
    timezone: string;
    country: string;
    /** Receitas regionais usadas por omissão. */
    region: "PT" | "BR";
    /** Nome do idioma, em português, para as instruções da IA. */
    aiLanguage: string;
  }
> = {
  "pt-PT": { native: "Português (Portugal)", short: "PT", intl: "pt-PT", stripe: "pt", timezone: "Europe/Lisbon", country: "PT", region: "PT", aiLanguage: "português de Portugal" },
  "pt-BR": { native: "Português (Brasil)", short: "BR", intl: "pt-BR", stripe: "pt-BR", timezone: "America/Sao_Paulo", country: "BR", region: "BR", aiLanguage: "português do Brasil" },
  en: { native: "English", short: "EN", intl: "en-GB", stripe: "en", timezone: "Europe/London", country: "GB", region: "PT", aiLanguage: "inglês (britânico)" },
  fr: { native: "Français", short: "FR", intl: "fr-FR", stripe: "fr", timezone: "Europe/Paris", country: "FR", region: "PT", aiLanguage: "francês, tratando a pessoa por «vous»" },
  it: { native: "Italiano", short: "IT", intl: "it-IT", stripe: "it", timezone: "Europe/Rome", country: "IT", region: "PT", aiLanguage: "italiano, tratando a pessoa por «tu»" },
  es: { native: "Español", short: "ES", intl: "es-ES", stripe: "es", timezone: "Europe/Madrid", country: "ES", region: "PT", aiLanguage: "espanhol de Espanha, tratando a pessoa por «tú»" },
};

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (locales as readonly string[]).includes(value);
}

/** Um valor qualquer (ex.: o perfil) como idioma válido; por omissão, pt-PT. */
export function asLocale(value: unknown): Locale {
  return isLocale(value) ? value : routing.defaultLocale;
}

/** Prefixo do endereço: "" para pt-PT, "/en" para inglês, etc. */
export function localePrefix(locale: Locale | string) {
  return locale === routing.defaultLocale || !isLocale(locale) ? "" : `/${locale}`;
}

/** Idioma de um caminho ("/en/hoje" → en; "/hoje" → pt-PT). */
export function localeFromPath(path: string): Locale {
  const first = path.split("/")[1];
  return isLocale(first) ? first : routing.defaultLocale;
}

export function intlLocale(locale: string) {
  return isLocale(locale) ? LOCALE_META[locale].intl : locale;
}

/** Texto escrito à mão em vários idiomas. Os dois portugueses são obrigatórios; os outros, opcionais. */
export type Localized<T = string> = Record<"pt-PT" | "pt-BR", T> & Partial<Record<Locale, T>>;

/**
 * O texto no idioma pedido. Nos idiomas novos, sem tradução devolve `null`
 * (é preferível esconder a mostrar português a quem escolheu outro idioma).
 */
export function pickLocalized<T>(value: Partial<Record<Locale, T>> | undefined | null, locale: Locale): T | null {
  if (!value) return null;
  return value[locale] ?? null;
}

/** Para dicionários que só existem nos dois portugueses (ex.: textos lidos só pela IA). */
export function ptVariant(locale: Locale): "pt-PT" | "pt-BR" {
  return locale === "pt-BR" ? "pt-BR" : "pt-PT";
}

/**
 * Instruções de sistema para a IA. Os dois portugueses têm a sua versão; nos outros idiomas
 * usa-se a de Portugal, com uma nota no fim para responder no idioma dela, com as mesmas regras.
 */
export function promptFor(prompts: Record<"pt-PT" | "pt-BR", string>, locale: Locale): string {
  if (locale === "pt-PT" || locale === "pt-BR") return prompts[locale];
  return `${prompts["pt-PT"]}

IDIOMA: ela usa a app em ${LOCALE_META[locale].aiLanguage}. Escreve tudo o que ela vai ler nesse idioma, natural e simples, em vez de português. As outras regras mantêm-se iguais, também nesse idioma: sem culpa, sem comentários sobre o corpo, sem promessas de resultados e sem expressões equivalentes a "queimar gordura", "secar" ou "corpo de verão".`;
}

/** Países que se podem escolher no perfil (valor inicial vem do idioma). */
export const COUNTRIES = ["PT", "BR", "GB", "FR", "IT", "ES"] as const;

/** Palavra que confirma o apagamento da conta, em cada idioma (igual a Me.deleteConfirmWord). */
export const DELETE_WORDS: Record<Locale, string> = { "pt-PT": "APAGAR", "pt-BR": "APAGAR", en: "DELETE", fr: "SUPPRIMER", it: "ELIMINA", es: "BORRAR" };
