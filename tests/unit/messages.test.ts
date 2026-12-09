import { describe, expect, it } from "vitest";
import ptPT from "../../messages/pt-PT.json";
import ptBR from "../../messages/pt-BR.json";
import { findEnglishWords, findForbiddenPhrases } from "@/lib/content/language-rules";

type Tree = { [k: string]: string | string[] | Tree };

function flatten(tree: Tree, prefix = ""): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(tree)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (typeof v === "string") out[key] = v;
    else if (Array.isArray(v)) v.forEach((item, i) => (out[`${key}.${i}`] = item));
    else Object.assign(out, flatten(v, key));
  }
  return out;
}

const PT = flatten(ptPT as Tree);
const BR = flatten(ptBR as Tree);
const ALLOWED_ENGLISH_KEYS = new Set<string>([]); // ex.: nomes de marcas, se algum dia for preciso

const placeholders = (s: string) => [...s.matchAll(/\{(\w+)/g)].map((m) => m[1]).sort();

describe("traduções", () => {
  it("pt-PT e pt-BR têm exatamente as mesmas chaves", () => {
    expect(Object.keys(BR).sort()).toEqual(Object.keys(PT).sort());
  });

  it("os parâmetros ({name}, {email}…) são os mesmos nas duas línguas", () => {
    for (const key of Object.keys(PT)) {
      expect(placeholders(BR[key] ?? ""), key).toEqual(placeholders(PT[key]));
    }
  });

  it("nenhum texto está vazio", () => {
    for (const [key, value] of [...Object.entries(PT), ...Object.entries(BR)]) {
      expect(value.trim(), key).not.toBe("");
    }
  });

  for (const [locale, messages] of [
    ["pt-PT", PT],
    ["pt-BR", BR],
  ] as const) {
    it(`${locale}: nenhuma palavra em inglês na interface`, () => {
      const hits = Object.entries(messages)
        .filter(([k]) => !ALLOWED_ENGLISH_KEYS.has(k))
        .flatMap(([k, v]) => findEnglishWords(v).map((w) => `${k}: "${w}"`));
      expect(hits).toEqual([]);
    });

    it(`${locale}: nenhuma expressão proibida (secção 3)`, () => {
      const hits = Object.entries(messages).flatMap(([k, v]) => findForbiddenPhrases(v).map((w) => `${k}: "${w}"`));
      expect(hits).toEqual([]);
    });
  }

  it("pt-PT trata por tu e pt-BR por você", () => {
    const pt = Object.values(PT).join(" ");
    const br = Object.values(BR).join(" ");
    expect(pt).not.toMatch(/\bvocê\b/i);
    expect(br).not.toMatch(/\b(tu|teu|tua|teus|tuas)\b/i);
  });

  it("pt-BR não usa termos típicos de pt-PT na interface", () => {
    const br = Object.values(BR).join(" ");
    for (const word of ["palavra-passe", "ecrã", "telemóvel", "registo"]) {
      expect(br.toLowerCase(), word).not.toContain(word);
    }
  });
});

describe("regras de linguagem", () => {
  it("deteta expressões proibidas e palavras em inglês", () => {
    expect(findForbiddenPhrases("Treino para queimar gordura")).toEqual(["queimar gordura"]);
    expect(findEnglishWords("Faz o teu check-in")).toEqual(["check-in"]);
    expect(findEnglishWords("Bom dia")).toEqual([]);
  });
});
