import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { ArrowLeft, MessageCircleQuestion } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { ArticleBody } from "@/components/learn/article-body";
import { TrackOnMount } from "@/components/analytics/track-on-mount";
import { formatIsoDate } from "@/lib/format";
import { isPublished } from "@/lib/learn/select";
import { getAppProfile, profileToday } from "@/server/app/profile";
import { learnFor } from "@/server/learn/articles";
import type { Locale } from "@/i18n/routing";

export default async function ArticlePage({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const loc = locale as Locale;
  const t = await getTranslations("Learn");
  const p = (await getAppProfile())!;
  const { list } = await learnFor(p, profileToday(p), p.locale);
  const article = list.find((a) => a.slug === slug);
  if (!article) notFound();

  return (
    <article className="flex flex-col gap-5">
      <TrackOnMount event="learn_article_open" props={{ slug: article.slug }} />
      <Link href="/eu/aprender" className="inline-flex min-h-touch w-fit items-center gap-2 font-semibold text-primary">
        <ArrowLeft className="size-5" aria-hidden /> {t("back")}
      </Link>
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-semibold">{article.title[loc] ?? article.title["pt-PT"]}</h1>
        <p className="text-muted">{t("minutes", { n: article.minutes })}</p>
        {!isPublished(article) ? <p className="rounded-lg bg-primary/10 p-3 font-semibold">{t("draft")}</p> : null}
      </header>
      {article.audioUrl ? (
        <figure className="flex flex-col gap-2">
          <figcaption className="font-semibold">{t("listen")}</figcaption>
          <audio controls preload="none" src={article.audioUrl} className="w-full" />
        </figure>
      ) : null}
      <ArticleBody body={article.body[loc] ?? article.body["pt-PT"]} />
      <footer className="flex flex-col gap-3 border-t border-border pt-4">
        {article.reviewed ? <p className="text-muted">{t("reviewedBy", { name: article.reviewed.by, date: formatIsoDate(article.reviewed.date, locale) })}</p> : null}
        <p className="text-muted">{t("disclaimer")}</p>
        <Link href="/pergunta" className="inline-flex min-h-touch items-center gap-2 font-semibold text-primary underline underline-offset-4">
          <MessageCircleQuestion className="size-5" aria-hidden /> {t("askMore")}
        </Link>
      </footer>
    </article>
  );
}
