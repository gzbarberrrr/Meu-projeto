import { getTranslations, setRequestLocale } from "next-intl/server";
import { Check, Dumbbell } from "lucide-react";
import { Link, redirect } from "@/i18n/navigation";
import { Card } from "@/components/ui/card";
import { WorkoutCard } from "@/components/move/workout-card";
import { LowEnergyButton } from "@/components/move/low-energy-button";
import { addDays, weekStart } from "@/lib/dates";
import { getAppProfile, profileToday } from "@/server/app/profile";
import { getPlanRange } from "@/server/app/day";
import { ensureWeekPlan } from "@/server/plans/generate";
import type { Locale } from "@/i18n/routing";

/** Mexer: o treino de hoje (o mesmo do Hoje), "dia sem energia" e a semana (secção 9.4). */
export default async function MovePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const loc = locale as Locale;
  const profile = await getAppProfile();
  if (!profile) redirect({ href: "/entrar", locale });
  const p = profile!;
  const t = await getTranslations("Move");
  const td = await getTranslations("DayPlan");
  const today = profileToday(p);
  const start = weekStart(today);
  await ensureWeekPlan(p.id, today);
  const week = await getPlanRange(p.id, start, addDays(start, 6), loc);
  const todays = week[today]?.workouts ?? [];
  const hasAny = Object.values(week).some((d) => d.workouts.length);
  const longDay = new Intl.DateTimeFormat(loc, { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });

  return (
    <>
      <h1 className="text-3xl font-semibold">{t("title")}</h1>
      {!hasAny ? (
        <Card className="flex flex-col items-center gap-4 py-10 text-center">
          <Dumbbell className="size-12 text-secondary-ink" aria-hidden />
          <p>{t("empty")}</p>
        </Card>
      ) : (
        <>
          <section aria-labelledby="today-title" className="flex flex-col gap-4">
            <h2 id="today-title" className="text-2xl font-semibold">
              {t("today")}
            </h2>
            {todays.length ? todays.map((w) => <WorkoutCard key={w.id} item={w} />) : <Card><p>{t("todayEmpty")}</p></Card>}
            <LowEnergyButton />
          </section>
          <section aria-labelledby="week-title" className="flex flex-col gap-3">
            <h2 id="week-title" className="text-2xl font-semibold">
              {t("week")}
            </h2>
            <ul className="flex flex-col gap-3">
              {Object.entries(week).map(([day, plan]) => (
                <li key={day} className="rounded-2xl border border-border bg-surface p-4">
                  <p className="font-semibold first-letter:uppercase">
                    {day === today ? `${t("today")} · ` : ""}
                    {longDay.format(new Date(`${day}T12:00:00Z`))}
                  </p>
                  {plan.workouts.length ? (
                    <ul className="mt-1 flex flex-col">
                      {plan.workouts.map((w) => (
                        <li key={w.id}>
                          <Link href={`/mexer/treino/${w.workout.slug}`} className="flex min-h-touch items-center gap-2 underline-offset-4 hover:underline">
                            {w.done ? <Check className="size-5 text-success-ink" aria-label={t("doneLabel")} /> : null}
                            <span>{w.workout.title}</span>
                            <span className="text-muted">· {td("minutes", { minutes: w.workout.durationMinutes })}</span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-muted">{t("rest")}</p>
                  )}
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </>
  );
}
