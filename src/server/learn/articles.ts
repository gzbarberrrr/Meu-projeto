import "server-only";
import { ARTICLES, type Article } from "@/content/learn/articles";
import { getCurrentUser, isAdminUser } from "@/lib/auth/session";
import { rankArticles, visibleArticles, weeklyArticle } from "@/lib/learn/select";
import type { AppProfile } from "@/server/app/profile";
import type { Locale } from "@/i18n/routing";

/** Artigos que esta pessoa pode ver, pela ordem do que mais lhe interessa, e a leitura da semana. */
export async function learnFor(profile: AppProfile, today: string, locale: Locale): Promise<{ list: Article[]; weekly: Article | null; admin: boolean }> {
  const { user } = await getCurrentUser();
  const admin = isAdminUser(user);
  const translated = ARTICLES.filter((article) => article.title[locale] && article.body[locale]);
  const list = rankArticles(visibleArticles(translated, { admin }), { mainSymptom: profile.main_symptom, symptoms: profile.symptoms, goal: profile.goal });
  const start = (profile.onboarding_completed_at ?? profile.created_at).slice(0, 10);
  return { list, weekly: weeklyArticle(list, start, today), admin };
}
