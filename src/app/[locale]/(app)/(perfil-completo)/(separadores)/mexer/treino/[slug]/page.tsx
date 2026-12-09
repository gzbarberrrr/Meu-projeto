import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ArrowLeft, Clock, Play } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { getWorkout } from "@/server/plans/pages";
import type { Locale } from "@/i18n/routing";

/** Treino: exercícios com vídeo ou imagem, instruções, versão mais fácil e mais difícil. */
export default async function WorkoutPage({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const w = await getWorkout(slug, locale as Locale);
  if (!w) notFound();
  const t = await getTranslations("Workout");
  const tm = await getTranslations("Move");
  const td = await getTranslations("DayPlan");

  return (
    <>
      <Link href="/mexer" className="inline-flex min-h-touch items-center gap-2 font-semibold text-primary">
        <ArrowLeft className="size-5" aria-hidden /> {t("back")}
      </Link>
      <header className="flex flex-col gap-2">
        {w.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={w.imageUrl} alt="" className="aspect-[16/9] w-full rounded-2xl object-cover" />
        ) : null}
        <p className="font-semibold text-secondary-ink">
          {tm(`category.${w.category}`)} · {tm(`level.${w.level}`)}
        </p>
        <h1 className="text-3xl font-semibold">{w.title}</h1>
        {w.description ? <p className="text-lg">{w.description}</p> : null}
        <p className="flex items-center gap-2 text-muted">
          <Clock className="size-5" aria-hidden /> {td("minutes", { minutes: w.durationMinutes })}
        </p>
      </header>
      <Button asChild size="full">
        <Link href={`/mexer/treino/${w.slug}/fazer`}>
          <Play aria-hidden /> {t("start")}
        </Link>
      </Button>
      <p className="text-muted">{t("screenOn")}</p>
      <section aria-labelledby="ex" className="flex flex-col gap-4">
        <h2 id="ex" className="text-2xl font-semibold">
          {t("exercises")}
        </h2>
        <ol className="flex flex-col gap-4">
          {w.exercises.map((e) => (
            <li key={e.position} className="flex flex-col gap-3 overflow-hidden rounded-2xl border border-border bg-surface">
              {e.videoUrl ? (
                <video src={e.videoUrl} poster={e.imageUrl ?? undefined} controls muted loop playsInline preload="metadata" className="aspect-video w-full bg-border object-cover" aria-label={e.name} />
              ) : e.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={e.imageUrl} alt={e.name} className="aspect-video w-full object-cover" loading="lazy" />
              ) : null}
              <div className="flex flex-col gap-2 px-4 pb-4">
                <h3 className="text-xl font-semibold">{e.name}</h3>
                <p className="text-muted">
                  {e.seconds ? t("setsSeconds", { sets: e.sets, seconds: e.seconds }) : t("setsReps", { sets: e.sets, reps: e.reps ?? 0 })}
                  {e.restSeconds ? ` · ${t("rest", { seconds: e.restSeconds })}` : ""}
                </p>
                <p>{e.instructions}</p>
                {e.easier ? (
                  <p>
                    <strong>{t("easier")}:</strong> {e.easier}
                  </p>
                ) : null}
                {e.harder ? (
                  <p>
                    <strong>{t("harder")}:</strong> {e.harder}
                  </p>
                ) : null}
              </div>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}
