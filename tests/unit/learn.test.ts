import { describe, expect, it } from "vitest";
import { ARTICLES, type Article } from "@/content/learn/articles";
import { isPublished, parseArticle, rankArticles, visibleArticles, weeklyArticle } from "@/lib/learn/select";
import { findEnglishWords, findForbiddenPhrases } from "@/lib/content/language-rules";

const all = (a: Article) => [a.title, a.summary, a.body].flatMap((x) => [["pt-PT", x["pt-PT"]] as const, ["pt-BR", x["pt-BR"]] as const]);

describe("artigos Aprender", () => {
  it("são os 6 da secção 9.5, com textos nos dois idiomas", () => {
    expect(ARTICLES).toHaveLength(6);
    expect(new Set(ARTICLES.map((a) => a.slug)).size).toBe(6);
    for (const a of ARTICLES) {
      expect(a.slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
      for (const [, text] of all(a)) expect(text.trim().length).toBeGreaterThan(10);
    }
  });

  it("cerca de 3 minutos de leitura", () => {
    for (const a of ARTICLES) {
      const words = a.body["pt-PT"].split(/\s+/).length;
      expect(words, a.slug).toBeGreaterThan(250);
      expect(words, a.slug).toBeLessThan(550);
    }
  });

  it("sem palavras proibidas nem em inglês", () => {
    for (const a of ARTICLES)
      for (const [loc, text] of all(a)) {
        expect(findForbiddenPhrases(text), `${a.slug} ${loc}`).toEqual([]);
        expect(findEnglishWords(text), `${a.slug} ${loc}`).toEqual([]);
      }
  });

  it("tratamento certo: tu em pt-PT, você em pt-BR", () => {
    for (const a of ARTICLES) {
      expect(a.body["pt-PT"], a.slug).not.toMatch(/\bvocê\b/i);
      expect(a.body["pt-BR"], a.slug).not.toMatch(/\b(tu|teu|tua|teus|tuas|contigo)\b/i);
    }
  });

  it("nunca recomenda doses de medicamentos ou suplementos", () => {
    for (const a of ARTICLES)
      for (const [, text] of all(a)) expect(text, a.slug).not.toMatch(/\d+\s?(mg|mcg|µg|UI)\b/i);
  });

  it("sem revisão profissional, só a administração vê", () => {
    const reviewed = { ...ARTICLES[0], slug: "revisto", reviewed: { by: "Nutricionista", date: "2026-12-01" } };
    const draft = { ...ARTICLES[1], reviewed: null };
    expect(isPublished(reviewed)).toBe(true);
    expect(visibleArticles([reviewed, draft], { admin: false }).map((a) => a.slug)).toEqual(["revisto"]);
    expect(visibleArticles([reviewed, draft], { admin: true })).toHaveLength(2);
  });

  it("leitura da semana: primeiro o que tem a ver com o sintoma principal dela, e muda todas as semanas", () => {
    const ranked = rankArticles(ARTICLES, { mainSymptom: "hot_flashes", symptoms: ["hot_flashes", "insomnia"], goal: "more_energy" });
    expect(ranked[0].topics).toContain("hot_flashes");
    expect(weeklyArticle(ranked, "2026-12-01", "2026-12-06")?.slug).toBe(ranked[0].slug);
    expect(weeklyArticle(ranked, "2026-12-01", "2026-12-08")?.slug).toBe(ranked[1].slug);
    expect(weeklyArticle(ranked, "2026-12-01", "2027-01-12")?.slug).toBe(ranked[0].slug); // 6 semanas depois, recomeça
    expect(weeklyArticle([], "2026-12-01", "2026-12-08")).toBeNull();
    const weight = rankArticles(ARTICLES, { mainSymptom: null, symptoms: [], goal: "lose_weight" });
    expect(weight[0].slug).toBe("porque-engordamos-na-barriga");
  });

  it("texto: subtítulos, listas e parágrafos, sem HTML", () => {
    expect(parseArticle("Olá **tu**.\n\n## Título\n\n- um\n- dois\n\n<b>x</b>")).toEqual([
      { kind: "paragraph", text: "Olá **tu**." },
      { kind: "heading", text: "Título" },
      { kind: "list", items: ["um", "dois"] },
      { kind: "paragraph", text: "<b>x</b>" },
    ]);
  });
});
