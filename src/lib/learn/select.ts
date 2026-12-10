/** Aprender: o que ela vê e qual é a "leitura da semana" (ligada ao sintoma principal). */
import { daysBetween } from "@/lib/dates";
import type { Article, LearnTopic } from "@/content/learn/articles";

export const isPublished = (a: Article) => Boolean(a.reviewed?.by && a.reviewed?.date);

/** Às utilizadoras, só os revistos. A administração vê também os rascunhos. */
export function visibleArticles(articles: Article[], opts: { admin: boolean }): Article[] {
  return articles.filter((a) => opts.admin || isPublished(a));
}

export interface LearnProfile {
  mainSymptom: string | null;
  symptoms: string[];
  goal: string | null;
}

/** Ordena pelo que mais tem a ver com ela; empate: a ordem do catálogo. */
export function rankArticles(articles: Article[], p: LearnProfile): Article[] {
  const goalTopic: Partial<Record<string, LearnTopic>> = { lose_weight: "weight", strength_and_bones: "strength", sleep_better: "insomnia", manage_symptoms: "hot_flashes" };
  const score = (a: Article) =>
    (p.mainSymptom && a.topics.includes(p.mainSymptom as LearnTopic) ? 4 : 0) +
    p.symptoms.filter((s) => a.topics.includes(s as LearnTopic)).length +
    (p.goal && goalTopic[p.goal] && a.topics.includes(goalTopic[p.goal]!) ? 2 : 0) +
    (a.topics.includes("general") ? 0.5 : 0);
  return articles
    .map((a, i) => ({ a, i, s: score(a) }))
    .sort((x, y) => y.s - x.s || x.i - y.i)
    .map((x) => x.a);
}

/** Um conteúdo por semana: na semana n desde o início, o n-ésimo da lista dela (e depois recomeça). */
export function weeklyArticle(ranked: Article[], startDate: string, today: string): Article | null {
  if (!ranked.length) return null;
  const week = Math.max(0, Math.floor(daysBetween(startDate, today) / 7));
  return ranked[week % ranked.length];
}

/** Partes do texto: subtítulos, listas e parágrafos (sem HTML). */
export type ArticleBlock = { kind: "heading"; text: string } | { kind: "list"; items: string[] } | { kind: "paragraph"; text: string };

export function parseArticle(body: string): ArticleBlock[] {
  return body
    .trim()
    .split(/\n{2,}/)
    .map((block): ArticleBlock => {
      const lines = block.split("\n").map((l) => l.trim()).filter(Boolean);
      if (lines.length === 1 && lines[0].startsWith("## ")) return { kind: "heading", text: lines[0].slice(3) };
      if (lines.every((l) => l.startsWith("- "))) return { kind: "list", items: lines.map((l) => l.slice(2)) };
      return { kind: "paragraph", text: lines.join(" ") };
    });
}
