import { getTranslations } from "next-intl/server";
import { BookOpen } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Card } from "@/components/ui/card";
import { isPublished } from "@/lib/learn/select";
import type { Article } from "@/content/learn/articles";
import type { Locale } from "@/i18n/routing";

export async function ArticleCard({ article, locale, highlight }: { article: Article; locale: Locale; highlight?: string }) {
  const t = await getTranslations("Learn");
  return (
    <Card className={highlight ? "flex flex-col gap-2 border-2 border-primary" : "flex flex-col gap-2"}>
      {highlight ? <p className="font-semibold text-primary">{highlight}</p> : null}
      <h3 className="flex items-start gap-2 text-xl font-semibold">
        <BookOpen className="mt-1 size-5 shrink-0 text-primary" aria-hidden />
        <Link href={`/eu/aprender/${article.slug}`} className="underline-offset-4 hover:underline">
          {article.title[locale] ?? article.title["pt-PT"]}
        </Link>
      </h3>
      <p>{article.summary[locale] ?? article.summary["pt-PT"]}</p>
      <p className="text-muted">
        {t("minutes", { n: article.minutes })}
        {!isPublished(article) ? ` · ${t("draft")}` : ""}
      </p>
    </Card>
  );
}
