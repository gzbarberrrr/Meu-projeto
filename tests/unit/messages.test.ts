import { describe, expect, it } from "vitest";
import ptPT from "../../messages/pt-PT.json";
import ptBR from "../../messages/pt-BR.json";
import en from "../../messages/en.json";
import fr from "../../messages/fr.json";
import it_ from "../../messages/it.json";
import es from "../../messages/es.json";
import { findEnglishWords, findForbiddenPhrases } from "@/lib/content/language-rules";

type Node = string | Node[] | { [k: string]: Node };

function flatten(node: Node, prefix = "", out: Record<string, string> = {}): Record<string, string> {
  if (typeof node === "string") out[prefix] = node;
  else for (const [k, v] of Object.entries(node)) flatten(v, prefix ? `${prefix}.${k}` : k, out);
  return out;
}

const ALL = {
  "pt-PT": flatten(ptPT as unknown as Node),
  "pt-BR": flatten(ptBR as unknown as Node),
  en: flatten(en as unknown as Node),
  fr: flatten(fr as unknown as Node),
  it: flatten(it_ as unknown as Node),
  es: flatten(es as unknown as Node),
} as const;
type Loc = keyof typeof ALL;
const PT = ALL["pt-PT"];
const BR = ALL["pt-BR"];
const NEW = ["en", "fr", "it", "es"] as const;

/** Rótulos exatos de menus do sistema (iPhone/Android), que nesses idiomas usam a palavra "Home". */
const ALLOWED_ENGLISH_KEYS: Partial<Record<Loc, Set<string>>> = {
  it: new Set(["Install.iosStep3", "Install.androidStep3", "Emails.welcome.body.1"]),
};

const placeholders = (s: string) => [...s.matchAll(/\{(\w+)\s*[,}]/g)].map((m) => m[1]).sort();

describe("traduções", () => {
  for (const loc of Object.keys(ALL) as Loc[]) {
    if (loc === "pt-PT") continue;
    it(`${loc} tem exatamente as mesmas chaves que pt-PT`, () => {
      expect(Object.keys(ALL[loc]).sort()).toEqual(Object.keys(PT).sort());
    });

    it(`${loc}: os parâmetros ({name}, {email}…) são os mesmos que em pt-PT`, () => {
      for (const key of Object.keys(PT)) {
        expect(placeholders(ALL[loc][key] ?? ""), `${loc} ${key}`).toEqual(placeholders(PT[key]));
      }
    });
  }

  it("nenhum texto está vazio", () => {
    for (const [loc, messages] of Object.entries(ALL)) {
      for (const [key, value] of Object.entries(messages)) expect(value.trim(), `${loc} ${key}`).not.toBe("");
    }
  });

  for (const loc of ["pt-PT", "pt-BR", "fr", "it", "es"] as const) {
    it(`${loc}: nenhuma palavra em inglês na interface`, () => {
      const allowed = ALLOWED_ENGLISH_KEYS[loc] ?? new Set<string>();
      const hits = Object.entries(ALL[loc])
        .filter(([k]) => !allowed.has(k))
        .flatMap(([k, v]) => findEnglishWords(v).map((w) => `${k}: "${w}"`));
      expect(hits).toEqual([]);
    });
  }

  for (const loc of Object.keys(ALL) as Loc[]) {
    it(`${loc}: nenhuma expressão proibida (secção 3)`, () => {
      const lang = loc === "pt-PT" || loc === "pt-BR" ? undefined : loc;
      const hits = Object.entries(ALL[loc]).flatMap(([k, v]) => findForbiddenPhrases(v, lang).map((w) => `${k}: "${w}"`));
      expect(hits).toEqual([]);
    });
  }

  it("os idiomas novos estão mesmo traduzidos (não são cópias do português)", () => {
    for (const loc of NEW) {
      const words = (v: string) => v.replace(/\{[^}]*\}/g, " ").split(/\s+/).filter((w) => w.length > 2).length;
      const same = Object.entries(PT).filter(([k, v]) => words(v) >= 4 && ALL[loc][k] === v).map(([k]) => k);
      expect(same, loc).toEqual([]);
    }
  });

  it("pt-PT trata por tu e pt-BR por você", () => {
    const pt = Object.values(PT).join(" ");
    const br = Object.values(BR).join(" ");
    expect(pt).not.toMatch(/\bvocê\b/i);
    expect(br).not.toMatch(/\b(tu|teu|tua|teus|tuas)\b/i);
  });

  it("francês trata por vous, italiano e espanhol por tu/tú", () => {
    const frText = Object.entries(ALL.fr)
      .filter(([k]) => k !== "Referral.shareText") // mensagem da utilizadora para uma amiga
      .map(([, v]) => v)
      .join(" ");
    expect(frText).not.toMatch(/(?<!\p{L})(tu|ton|ta|tes|toi)(?!\p{L})/iu);
    expect(Object.values(ALL.it).join(" ")).not.toMatch(/\b(Lei|Suo|Sua)\b/);
    expect(Object.values(ALL.es).join(" ")).not.toMatch(/\busted(es)?\b/i);
  });

  it("pt-BR não usa termos típicos de pt-PT na interface", () => {
    const br = Object.values(BR).join(" ");
    for (const word of ["palavra-passe", "ecrã", "telemóvel", "registo"]) {
      expect(br.toLowerCase(), word).not.toContain(word);
    }
  });

  it("a palavra de confirmação para apagar a conta é a mesma que o servidor aceita", async () => {
    const { DELETE_WORDS } = await import("@/i18n/locales");
    for (const loc of Object.keys(ALL) as Loc[]) {
      expect(ALL[loc]["Me.deleteConfirmWord"], loc).toBe(DELETE_WORDS[loc]);
    }
  });
});

describe("regras de linguagem", () => {
  it("deteta expressões proibidas e palavras em inglês", () => {
    expect(findForbiddenPhrases("Treino para queimar gordura")).toEqual(["queimar gordura"]);
    expect(findForbiddenPhrases("Get your summer body", "en")).toEqual(["summer body"]);
    expect(findForbiddenPhrases("Bruciare i grassi in fretta", "it")).toEqual(["bruciare i grassi"]);
    expect(findEnglishWords("Faz o teu check-in")).toEqual(["check-in"]);
    expect(findEnglishWords("Bom dia")).toEqual([]);
  });
});
