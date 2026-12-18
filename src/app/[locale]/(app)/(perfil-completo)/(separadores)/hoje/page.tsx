import { getTranslations, setRequestLocale } from "next-intl/server";
import { Award, CalendarHeart, ChefHat, MessageCircleQuestion, Moon, PartyPopper, Sparkles } from "lucide-react";
import { Link, redirect } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ProgressRing } from "@/components/app/progress-ring";
import { WaterButtons } from "@/components/app/water-buttons";
import { DayPlanList } from "@/components/app/day-plan-list";
import { createClient } from "@/lib/supabase/server";
import { addDays, dayPart, daysUntilMonday, hourIn, todayIn, weekday } from "@/lib/dates";
import { pickTodayCard } from "@/lib/day/card";
import { MOVEMENT_TARGET_MINUTES, ratio } from "@/lib/day/progress";
import { formatNumber } from "@/lib/format";
import { getAppProfile, getTargetsFor } from "@/server/app/profile";
import { getDayPlan, getDayProgress } from "@/server/app/day";
import { ensureWeekPlan } from "@/server/plans/generate";
import { listAchievements } from "@/server/achievements";
import { learnFor } from "@/server/learn/articles";
import { ArticleCard } from "@/components/learn/article-card";
import type { Locale } from "@/i18n/routing";

export default async function TodayPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const loc = locale as Locale;
  const profile = await getAppProfile();
  if (!profile) redirect({ href: "/entrar", locale });
  // A primeira entrada leva ao registo guiado, nunca a um painel vazio (secção 8).
  if (!profile!.onboarding_completed_at) redirect({ href: "/comecar", locale });
  const p = profile!;

  const t = await getTranslations("Today");
  const tp = await getTranslations("Phase");
  const tc = await getTranslations("Checkin");
  const tt = await getTranslations("Tips");
  const ta = await getTranslations("Assistant");
  const tz = p.timezone || "Europe/Lisbon";
  const today = todayIn(tz);
  const part = dayPart(hourIn(tz));

  // Plano da semana: gerado na primeira visita da semana (e pela tarefa de segunda-feira).
  await ensureWeekPlan(p.id, today);
  const supabase = await createClient();
  const [{ data: checkin }, targets, plan, progress, achievements] = await Promise.all([
    supabase.from("checkins").select("symptoms").eq("user_id", p.id).eq("date", today).maybeSingle<{ symptoms: string[] }>(),
    getTargetsFor(p.id, today),
    getDayPlan(p.id, today, loc),
    getDayProgress(p.id, today, loc),
    listAchievements(supabase, p.id, loc),
  ]);
  // Conquista dos últimos 3 dias: um aviso discreto, sem confetes nem pressão.
  const recentSince = addDays(today, -2);
  const newAchievement = achievements
    .filter((a) => a.earnedAt && todayIn(tz, new Date(a.earnedAt)) >= recentSince)
    .sort((a, b) => b.earnedAt!.localeCompare(a.earnedAt!))[0];
  const tach = await getTranslations("Achievements");
  const tl = await getTranslations("Learn");
  const { weekly } = await learnFor(p, today, p.locale);
  const card = pickTodayCard(part, today, checkin);
  const firstDay = p.onboarding_completed_at && todayIn(tz, new Date(p.onboarding_completed_at)) === today;
  const name = p.name ?? "";
  // O jantar é a refeição que ela costuma fazer para a casa toda: tem um cartão só dele.
  const dinner = plan.meals.find((m) => m.mealType === "dinner" && !m.done) ?? null;
  const th = await getTranslations("Household");
  const n = (v: number) => formatNumber(v, loc);

  return (
    <>
      <header className="flex flex-col gap-1">
        <h1 className="text-3xl font-semibold">{t(`greetingPart.${part}`, { name })}</h1>
        <p className="text-lg text-muted">{tp(p.phase ?? "unknown")}</p>
        {firstDay ? (
          <p className="mt-2 inline-flex w-fit items-center gap-2 rounded-full bg-primary/10 px-4 py-2 font-semibold text-primary">
            <PartyPopper className="size-5" aria-hidden /> {t("firstDay")}
          </p>
        ) : null}
      </header>

      {newAchievement ? (
        <Card className="flex items-start gap-3">
          <Award className="mt-1 size-8 shrink-0 text-primary" aria-hidden />
          <div className="flex flex-col gap-1">
            <h2 className="text-xl font-semibold">
              {tach("newTitle")}: {newAchievement.title}
            </h2>
            <p>{newAchievement.description}</p>
            <Link href="/eu#conquistas" className="inline-flex min-h-touch items-center font-semibold text-primary underline underline-offset-4">
              {tach("seeAll")}
            </Link>
          </div>
        </Card>
      ) : null}

      {card.kind === "checkin" ? (
        <Card className="flex flex-col gap-3 border-2 border-primary">
          <h2 className="text-2xl font-semibold">{t("card.morningTitle")}</h2>
          <p>{t("card.morningText")}</p>
          <Button asChild size="full">
            <Link href="/sentir/registo">{t("card.morningCta")}</Link>
          </Button>
        </Card>
      ) : null}
      {card.kind === "tip" ? (
        <Card className="flex flex-col gap-3">
          <h2 className="flex items-center gap-2 text-2xl font-semibold">
            <Sparkles className="size-6 text-secondary-ink" aria-hidden /> {t("card.tipTitle")}
          </h2>
          {card.symptom !== "general" ? <p className="font-semibold text-secondary-ink">{t("card.tipFor", { symptom: tc(`symptom.${card.symptom}`).toLowerCase() })}</p> : null}
          <p>{tt(`${card.symptom}.${card.index}`)}</p>
          <Link href="/sentir/registo" className="inline-flex min-h-touch items-center font-semibold text-primary underline underline-offset-4">
            {t("card.editCheckin")}
          </Link>
        </Card>
      ) : null}
      {card.kind === "evening" ? (
        <Card className="flex flex-col gap-3">
          <h2 className="flex items-center gap-2 text-2xl font-semibold">
            <Moon className="size-6 text-primary" aria-hidden /> {t("card.eveningTitle")}
          </h2>
          <p>{t("card.eveningText")}</p>
          <ul className="list-disc space-y-1 pl-6">
            {[0, 1, 2, 3].map((i) => (
              <li key={i}>{t(`card.eveningRoutine.${i}`)}</li>
            ))}
          </ul>
          {!card.hasCheckin ? (
            <Link href="/sentir/registo" className="inline-flex min-h-touch items-center font-semibold text-primary underline underline-offset-4">
              {t("card.noCheckinLater")} {t("card.morningCta")}
            </Link>
          ) : null}
        </Card>
      ) : null}

      {dinner ? (
        <Card className="flex flex-col gap-3" data-testid="today-dinner">
          <h2 className="flex items-center gap-2 text-2xl font-semibold">
            <ChefHat className="size-6 text-primary" aria-hidden /> {th("dinnerTitle")}
          </h2>
          <p className="text-xl font-semibold">{dinner.recipe.title}</p>
          <p className="text-muted">
            {th("dinnerMeta", { minutes: dinner.recipe.prepMinutes, count: p.household_size ?? 1 })}
          </p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button asChild size="full">
              <Link href={`/comer/receita/${dinner.recipe.slug}`}>{th("dinnerCta")}</Link>
            </Button>
            <Button asChild variant="outline" size="full">
              <Link href="/comer/lista">{th("listCta")}</Link>
            </Button>
          </div>
        </Card>
      ) : null}

      <section aria-labelledby="plan-title" className="flex flex-col gap-3">
        <h2 id="plan-title" className="text-2xl font-semibold">
          {t("planTitle")}
        </h2>
        {plan.meals.length || plan.workouts.length ? (
          <DayPlanList meals={plan.meals} workouts={plan.workouts} />
        ) : (
          <Card>
            <p>{t("planEmpty")}</p>
          </Card>
        )}
      </section>

      <section aria-labelledby="progress-title" className="flex flex-col gap-3">
        <h2 id="progress-title" className="text-2xl font-semibold">
          {t("progressTitle")}
        </h2>
        {targets ? (
          <Card className="grid grid-cols-2 gap-6 sm:grid-cols-4">
            <ProgressRing label={t("protein")} value={n(progress.proteinG)} target={n(targets.protein_g)} unit="g" ratio={ratio(progress.proteinG, targets.protein_g)} />
            <ProgressRing label={t("water")} value={n(progress.waterMl)} target={n(targets.water_ml)} unit="ml" ratio={ratio(progress.waterMl, targets.water_ml)}>
              <WaterButtons ml={progress.waterMl} />
            </ProgressRing>
            <ProgressRing
              label={t("movement")}
              value={n(progress.movementMinutes)}
              target={n(MOVEMENT_TARGET_MINUTES)}
              unit="min"
              ratio={ratio(progress.movementMinutes, MOVEMENT_TARGET_MINUTES)}
            />
            {!p.hide_calories ? (
              <ProgressRing label={t("calories")} value={n(progress.kcal)} target={n(targets.kcal)} unit="kcal" ratio={ratio(progress.kcal, targets.kcal)} />
            ) : null}
          </Card>
        ) : (
          <Card className="flex flex-col gap-3">
            <p>{t("noTargets")}</p>
            <Button asChild variant="outline">
              <Link href="/eu">{t("completeProfile")}</Link>
            </Button>
          </Card>
        )}
      </section>

      <Card className="flex flex-col gap-3">
        <h2 className="flex items-center gap-2 text-2xl font-semibold">
          <MessageCircleQuestion className="size-6 text-primary" aria-hidden /> {ta("todayTitle")}
        </h2>
        <p>{ta("todayText")}</p>
        <Button asChild variant="outline" size="full">
          <Link href="/pergunta">{ta("todayCta")}</Link>
        </Button>
      </Card>

      {weekly ? <ArticleCard article={weekly} locale={loc} highlight={tl("weekTitle")} /> : null}

      <p className="flex items-center gap-2 text-muted">
        <CalendarHeart className="size-5" aria-hidden />
        {weekday(today) === 1 ? t("newContentToday") : t("newContent", { days: daysUntilMonday(today) })}
      </p>
    </>
  );
}
