import { getTranslations, setRequestLocale } from "next-intl/server";
import { Camera, ShoppingCart, UtensilsCrossed } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { MealLogList } from "@/components/eat/meal-log-list";
import { getPathname, Link, redirect } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { MealCard } from "@/components/eat/meal-card";
import { KeepOffline } from "@/components/pwa/keep-offline";
import { addDays, isIsoDate, weekStart } from "@/lib/dates";
import { formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";
import { getAppProfile, getTargetsFor, profileToday } from "@/server/app/profile";
import { getPlanRange } from "@/server/app/day";
import { ensureWeekPlan } from "@/server/plans/generate";
import type { Locale } from "@/i18n/routing";

/** Comer: o plano da semana, dia a dia (o mesmo plano do Hoje), e a lista de compras (secção 9.3). */
export default async function EatPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ dia?: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const loc = locale as Locale;
  const profile = await getAppProfile();
  if (!profile) redirect({ href: "/entrar", locale });
  const p = profile!;
  const t = await getTranslations("Eat");
  const today = profileToday(p);
  const start = weekStart(today);
  const end = addDays(start, 6);
  const { dia } = await searchParams;
  const day = isIsoDate(dia) && dia >= start && dia <= end ? dia : today;

  await ensureWeekPlan(p.id, today);
  const tl = await getTranslations("MealLog");
  const supabase = await createClient();
  const [week, targets, { data: logs }] = await Promise.all([
    getPlanRange(p.id, start, end, loc),
    getTargetsFor(p.id, day),
    supabase.from("meal_logs").select("id, source, meal_type, foods, kcal, protein_g").eq("user_id", p.id).eq("date", day).neq("source", "plan").order("created_at"),
  ]);
  const dayLogs = (logs ?? []).map((l) => ({
    id: l.id as number,
    source: l.source as "photo" | "manual",
    mealType: l.meal_type as string | null,
    foods: ((l.foods as { name?: string }[]) ?? []).map((f) => f.name ?? "").filter(Boolean),
    kcal: l.kcal as number | null,
    proteinG: l.protein_g == null ? null : Number(l.protein_g),
  }));
  const plan = week[day];
  const weekHasMeals = Object.values(week).some((d) => d.meals.length);
  const n = (v: number) => formatNumber(v, loc);
  const totalKcal = plan.meals.reduce((s, m) => s + m.recipe.kcal, 0);
  const totalProtein = plan.meals.reduce((s, m) => s + m.recipe.proteinG, 0);
  const shortDay = new Intl.DateTimeFormat(loc, { weekday: "short", timeZone: "UTC" });
  const dayNum = new Intl.DateTimeFormat(loc, { day: "numeric", timeZone: "UTC" });
  const longDay = new Intl.DateTimeFormat(loc, { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
  const asDate = (d: string) => new Date(`${d}T12:00:00Z`);

  return (
    <>
      <h1 className="text-3xl font-semibold">{t("title")}</h1>

      {!weekHasMeals ? (
        <Card className="flex flex-col items-center gap-4 py-10 text-center">
          <UtensilsCrossed className="size-12 text-secondary-ink" aria-hidden />
          <p>{t("empty")}</p>
        </Card>
      ) : (
        <>
          <KeepOffline urls={["/comer", "/comer/lista", "/hoje"].map((href) => getPathname({ href, locale: loc }))} />
          <nav aria-label={t("weekNav")} className="-mx-5 overflow-x-auto px-5">
            <ul className="flex gap-2">
              {Object.keys(week).map((d) => {
                const selected = d === day;
                return (
                  <li key={d}>
                    <Link
                      href={d === today ? "/comer" : `/comer?dia=${d}`}
                      aria-current={selected ? "date" : undefined}
                      aria-label={longDay.format(asDate(d))}
                      className={cn(
                        "flex min-h-touch min-w-[3.5rem] flex-col items-center justify-center rounded-xl border-2 px-2 py-1",
                        selected ? "border-primary bg-primary text-primary-foreground" : "border-border bg-surface",
                      )}
                    >
                      <span className="capitalize">{d === today ? t("today") : shortDay.format(asDate(d)).replace(".", "")}</span>
                      <span className="text-lg font-semibold">{dayNum.format(asDate(d))}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          <section aria-labelledby="day-title" className="flex flex-col gap-4">
            <div className="flex flex-col gap-1">
              <h2 id="day-title" className="text-2xl font-semibold first-letter:uppercase">
                {longDay.format(asDate(day))}
              </h2>
              {plan.meals.length ? (
                <p className="text-muted">
                  {p.hide_calories
                    ? t("dayTotalNoKcal", { protein: n(totalProtein) })
                    : t("dayTotal", { kcal: n(totalKcal), protein: n(totalProtein) })}
                  {targets ? ` · ${p.hide_calories ? t("targetNoKcal", { protein: n(targets.protein_g) }) : t("target", { kcal: n(targets.kcal), protein: n(targets.protein_g) })}` : ""}
                </p>
              ) : null}
            </div>
            {plan.meals.length ? (
              plan.meals.map((m) => <MealCard key={m.id} meal={m} hideCalories={p.hide_calories} canSwap={day >= today} />)
            ) : (
              <Card>
                <p>{t("noMealsDay")}</p>
              </Card>
            )}
          </section>

          <Card className="flex flex-col gap-3">
            <h2 className="flex items-center gap-2 text-2xl font-semibold">
              <Camera className="size-6 text-primary" aria-hidden /> {tl("entryTitle")}
            </h2>
            {dayLogs.length ? (
              <>
                <h3 className="text-lg font-semibold">{tl("todayLogs")}</h3>
                <MealLogList items={dayLogs} hideCalories={p.hide_calories} />
              </>
            ) : (
              <p>{tl("entryText")}</p>
            )}
            {day === today ? (
              <Button asChild variant="outline" size="full">
                <Link href="/comer/registar">{tl("entryCta")}</Link>
              </Button>
            ) : null}
          </Card>

          <Card className="flex flex-col gap-3">
            <h2 className="flex items-center gap-2 text-2xl font-semibold">
              <ShoppingCart className="size-6 text-primary" aria-hidden /> {t("shoppingTitle")}
            </h2>
            <p>{t("shoppingText")}</p>
            <Button asChild size="full">
              <Link href="/comer/lista">{t("shoppingCta")}</Link>
            </Button>
          </Card>
        </>
      )}
    </>
  );
}
