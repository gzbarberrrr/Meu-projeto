import { getTranslations, setRequestLocale } from "next-intl/server";
import { ArrowLeft } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Card } from "@/components/ui/card";
import { ArticleCard } from "@/components/learn/article-card";
import { getAppProfile, profileToday } from "@/server/app/profile";
import { learnFor } from "@/server/learn/articles";
import type { Locale } from "@/i18n/routing";

export async function generateMetadata() {
  const t = await getTranslations("Learn");
  return { title: t("title") };
}

export default async function LearnPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const loc = locale as Locale;
  const t = await getTranslations("Learn");
  const tm = await getTranslations("Me");
  const p = (await getAppProfile())!;
  const { list, weekly } = await learnFor(p, profileToday(p), p.locale);
  const rest = list.filter((a) => a.slug !== weekly?.slug);

  return (
    <>
      <Link href="/eu" className="inline-flex min-h-touch w-fit items-center gap-2 font-semibold text-primary">
        <ArrowLeft className="size-5" aria-hidden /> {tm("title")}
      </Link>
      <h1 className="text-3xl font-semibold">{t("title")}</h1>
      <p>{t("intro")}</p>
      {!weekly ? (
        <Card>
          <p>{t("empty")}</p>
        </Card>
      ) : (
        <>
          <ArticleCard article={weekly} locale={loc} highlight={t("weekTitle")} />
          {rest.length ? (
            <section aria-labelledby="learn-all" className="flex flex-col gap-3">
              <h2 id="learn-all" className="text-2xl font-semibold">
                {t("allTitle")}
              </h2>
              {rest.map((a) => (
                <ArticleCard key={a.slug} article={a} locale={loc} />
              ))}
            </section>
          ) : null}
        </>
      )}
    </>
  );
}
