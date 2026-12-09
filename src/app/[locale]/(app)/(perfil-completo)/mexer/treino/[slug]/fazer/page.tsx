import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { WorkoutPlayer } from "@/components/move/workout-player";
import { getWorkout } from "@/server/plans/pages";
import type { Locale } from "@/i18n/routing";

/** Leitor do treino em ecrã inteiro (sem a navegação inferior), com temporizador e repetições em letra grande. */
export default async function PlayerPage({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const w = await getWorkout(slug, locale as Locale);
  if (!w) notFound();
  return (
    <main id="conteudo" className="mx-auto flex min-h-dvh max-w-3xl flex-col px-5 py-6">
      <WorkoutPlayer workout={w} />
    </main>
  );
}
