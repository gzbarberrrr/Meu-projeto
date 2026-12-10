import { describe, expect, it } from "vitest";
import { asLocale, intlLocale, localeFromPath, localePrefix, LOCALE_META, pickLocalized, promptFor, ptVariant } from "@/i18n/locales";
import { routing } from "@/i18n/routing";
import { MESSAGES } from "@/i18n/messages";

describe("idiomas", () => {
  it("há seis idiomas, com pt-PT por omissão e sem prefixo", () => {
    expect(routing.locales).toEqual(["pt-PT", "pt-BR", "en", "fr", "it", "es"]);
    expect(localePrefix("pt-PT")).toBe("");
    expect(localePrefix("fr")).toBe("/fr");
    expect(localePrefix("qualquer")).toBe("");
  });

  it("lê o idioma de um caminho e aceita só valores conhecidos", () => {
    expect(localeFromPath("/en/hoje")).toBe("en");
    expect(localeFromPath("/pt-BR/planos")).toBe("pt-BR");
    expect(localeFromPath("/hoje")).toBe("pt-PT");
    expect(asLocale("es")).toBe("es");
    expect(asLocale("de")).toBe("pt-PT");
    expect(asLocale(null)).toBe("pt-PT");
  });

  it("cada idioma tem as mensagens, o nome no próprio idioma e os valores do Stripe e do Intl", () => {
    for (const l of routing.locales) {
      expect(MESSAGES[l].Common.appName).toBe("NutriPhase");
      expect(LOCALE_META[l].native.length).toBeGreaterThan(3);
      expect(() => new Intl.NumberFormat(intlLocale(l))).not.toThrow();
    }
    expect(LOCALE_META.fr.stripe).toBe("fr");
    expect(LOCALE_META["pt-PT"].stripe).toBe("pt");
  });

  it("textos manuais: nos idiomas novos, sem tradução não se mostra português", () => {
    const value = { "pt-PT": "Olá", "pt-BR": "Oi", en: "Hello" };
    expect(pickLocalized(value, "en")).toBe("Hello");
    expect(pickLocalized(value, "fr")).toBeNull();
    expect(ptVariant("pt-BR")).toBe("pt-BR");
    expect(ptVariant("it")).toBe("pt-PT");
  });

  it("instruções da IA: português tal como está; outros idiomas pedem resposta nesse idioma com as mesmas regras", () => {
    const prompts = { "pt-PT": "Escreve em português de Portugal.", "pt-BR": "Escreva em português do Brasil." };
    expect(promptFor(prompts, "pt-BR")).toBe(prompts["pt-BR"]);
    const it_ = promptFor(prompts, "it");
    expect(it_.startsWith(prompts["pt-PT"])).toBe(true);
    expect(it_).toContain("italiano");
    expect(it_).toContain("sem culpa");
  });
});
