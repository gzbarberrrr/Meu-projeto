import { getTranslations, setRequestLocale } from "next-intl/server";
import { CheckCircle2, ChevronLeft, ChevronRight, FileDown, Lightbulb, NotebookPen } from "lucide-react";
import { findCorrelations, MIN_DAYS } from "@/lib/insights/correlations";
import { loadInsightDays } from "@/server/insights/data";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { TrendChart } from "@/components/feel/trend-chart";
import { createClient } from "@/lib/supabase/server";
import { addDays, monthGrid } from "@/lib/dates";
import { CHECKIN_SYMPTOMS } from "@/lib/checkin/schema";
import { average, dayState, isFilter, series, symptomDays, type DayState, type FeelCheckin, type Filter } from "@/lib/feel/stats";
import { formatDecimal, formatIsoDate, formatIsoDay, formatMonth } from "@/lib/format";
import { cn } from "@/lib/utils";
import { getAppProfile, profileToday } from "@/server/app/profile";

const RANGES = [7, 30, 90] as const;
const STATE_CLASS: Record<DayState, string> = {
  none: "border border-border bg-surface text-muted",
  low: "bg-secondary/40 text-foreground",
  mid: "bg-warning/40 text-foreground",
  high: "bg-success/50 text-foreground",
  symptomYes: "bg-primary text-primary-foreground",
  symptomNo: "bg-primary/10 text-foreground",
};

export default async function FeelPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ mes?: string; filtro?: string; periodo?: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const sp = await searchParams;
  const t = await getTranslations("Feel");
  const ti = await getTranslations("Insights");
  const tc = await getTranslations("Checkin");
  const profile = (await getAppProfile())!;
  const today = profileToday(profile);
  const thisMonth = today.slice(0, 7);
  const month = sp.mes && /^\d{4}-(0[1-9]|1[0-2])$/.test(sp.mes) && sp.mes <= thisMonth ? sp.mes : thisMonth;
  const filter: Filter = isFilter(sp.filtro) ? sp.filtro : "wellbeing";
  const range = (RANGES as readonly number[]).includes(Number(sp.periodo)) ? Number(sp.periodo) : 30;

  const grid = monthGrid(month);
  const from = [grid.days[0], addDays(today, -89)].sort()[0];
  const supabase = await createClient();
  const { data } = await supabase
    .from("checkins")
    .select("date, sleep, energy, mood, symptoms, hot_flashes_count")
    .eq("user_id", profile.id)
    .gte("date", from)
    .lte("date", today)
    .order("date");
  const checkins = (data ?? []) as FeelCheckin[];
  // Ligações descobertas: últimas 4 semanas, calculadas em código (sem IA).
  const insightDays = await loadInsightDays(supabase, profile.id, addDays(today, -27), today);
  const loggedDays = insightDays.filter((d) => d.sleep != null || d.energy != null || d.mood != null).length;
  const correlations = findCorrelations(insightDays);
  const byDate = new Map(checkins.map((c) => [c.date, c]));
  const doneToday = byDate.has(today);

  const prev = addDays(`${month}-01`, -1).slice(0, 7);
  const next = addDays(`${month}-01`, 32).slice(0, 7);
  const q = (o: Partial<{ mes: string; filtro: string; periodo: number }>) => {
    const params = new URLSearchParams({ mes: month, filtro: filter, periodo: String(range), ...Object.fromEntries(Object.entries(o).map(([k, v]) => [k, String(v)])) });
    return `/sentir?${params.toString()}`;
  };
  const symptomLabel = filter === "wellbeing" ? "" : tc(`symptom.${filter}`).toLowerCase();
  const stateLabel = (s: DayState) => (s === "symptomYes" || s === "symptomNo" ? t(`legend.${s}`, { symptom: symptomLabel }) : t(`legend.${s}`));
  const legend: DayState[] = filter === "wellbeing" ? ["low", "mid", "high", "none"] : ["symptomYes", "symptomNo", "none"];

  const sleep = series(checkins, today, range, "sleep");
  const energy = series(checkins, today, range, "energy");
  const flashes = series(checkins, today, range, "hotFlashes");
  const summary = (label: string, pts: { value: number | null }[]) => {
    const a = average(pts);
    return a ? t("chartSummary", { label, avg: formatDecimal(a.avg, locale), days: a.days }) : null;
  };
  const counts = symptomDays(checkins, addDays(today, -range + 1), today);
  const fmt = (d: string) => formatIsoDate(d, locale);

  return (
    <>
      <h1 className="text-3xl font-semibold">{t("title")}</h1>

      {doneToday ? (
        <Card className="flex flex-col gap-3">
          <p className="flex items-center gap-2 font-semibold text-success-ink">
            <CheckCircle2 className="size-6" aria-hidden /> {t("checkinDone")}
          </p>
          <Link href="/sentir/registo" className="inline-flex min-h-touch items-center font-semibold text-primary underline underline-offset-4">
            {t("checkinEdit")}
          </Link>
        </Card>
      ) : (
        <Button asChild size="full">
          <Link href="/sentir/registo">{t("checkinCta")}</Link>
        </Button>
      )}

      {checkins.length === 0 ? (
        <Card>
          <p>{t("empty")}</p>
        </Card>
      ) : null}

      <section aria-labelledby="cal-title" className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-2">
          <h2 id="cal-title" className="text-2xl font-semibold">
            {t("calendarTitle")}
          </h2>
        </div>
        <form method="get" className="flex flex-col gap-2">
          <label htmlFor="filtro" className="font-semibold">
            {t("filter")}
          </label>
          <div className="flex gap-2">
            <input type="hidden" name="mes" value={month} />
            <input type="hidden" name="periodo" value={range} />
            <select id="filtro" name="filtro" defaultValue={filter} className="min-h-touch flex-1 rounded-lg border-2 border-border bg-surface px-3 text-lg">
              <option value="wellbeing">{t("filterWellbeing")}</option>
              {CHECKIN_SYMPTOMS.map((s) => (
                <option key={s} value={s}>
                  {tc(`symptom.${s}`)}
                </option>
              ))}
            </select>
            <Button type="submit" variant="outline">
              {t("filter")}
            </Button>
          </div>
        </form>
        <div className="flex items-center justify-between">
          <Link href={q({ mes: prev })} aria-label={t("prevMonth")} className="flex size-12 items-center justify-center rounded-full hover:bg-primary/10">
            <ChevronLeft aria-hidden />
          </Link>
          <p className="text-lg font-semibold first-letter:uppercase" aria-live="polite">
            {formatMonth(month, locale)}
          </p>
          {month < thisMonth ? (
            <Link href={q({ mes: next })} aria-label={t("nextMonth")} className="flex size-12 items-center justify-center rounded-full hover:bg-primary/10">
              <ChevronRight aria-hidden />
            </Link>
          ) : (
            <span className="size-12" />
          )}
        </div>
        <div role="grid" aria-label={formatMonth(month, locale)} className="grid grid-cols-7 gap-0.5">
          {(t.raw("weekdays") as string[]).map((d, i) => (
            <div key={i} role="columnheader" aria-label={(t.raw("weekdaysLong") as string[])[i]} className="py-1 text-center font-semibold text-muted">
              {d}
            </div>
          ))}
          {Array.from({ length: grid.offset }, (_, i) => (
            <div key={`e${i}`} aria-hidden />
          ))}
          {grid.days.map((d) => {
            const state = dayState(byDate.get(d), filter);
            const future = d > today;
            const editable = !future && d >= addDays(today, -60);
            const label = t("dayLabel", { date: formatIsoDay(d, locale), state: stateLabel(state) });
            const cls = cn(
              "flex aspect-square min-h-12 items-center justify-center rounded-lg text-lg font-semibold",
              future ? "text-muted opacity-50" : STATE_CLASS[state],
              d === today && "ring-2 ring-primary ring-offset-2 ring-offset-background",
            );
            return editable ? (
              <Link key={d} role="gridcell" href={`/sentir/registo?data=${d}`} aria-label={label} className={cls}>
                {Number(d.slice(8))}
              </Link>
            ) : (
              <div key={d} role="gridcell" aria-label={future ? formatIsoDay(d, locale) : label} className={cls}>
                {Number(d.slice(8))}
              </div>
            );
          })}
        </div>
        <ul className="flex flex-wrap gap-x-5 gap-y-2" aria-label={t("filter")}>
          {legend.map((s) => (
            <li key={s} className="flex items-center gap-2">
              <span className={cn("size-5 rounded", STATE_CLASS[s])} aria-hidden />
              {stateLabel(s)}
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="trends-title" className="flex flex-col gap-4">
        <h2 id="trends-title" className="text-2xl font-semibold">
          {t("trendsTitle")}
        </h2>
        <nav className="grid grid-cols-3 gap-2" aria-label={t("trendsTitle")}>
          {RANGES.map((r) => (
            <Link
              key={r}
              href={q({ periodo: r })}
              aria-current={r === range ? "true" : undefined}
              className={cn(
                "flex min-h-touch items-center justify-center rounded-xl border-2 font-semibold",
                r === range ? "border-primary bg-primary text-primary-foreground" : "border-border bg-surface",
              )}
            >
              {t(`range.${r}`)}
            </Link>
          ))}
        </nav>
        <Card className="flex flex-col gap-6">
          <TrendChart title={t("sleep")} points={sleep} max={5} kind="line" summary={summary(t("sleep"), sleep)} formatDate={fmt} emptyText={t("noData")} />
          <TrendChart title={t("energy")} points={energy} max={5} kind="line" summary={summary(t("energy"), energy)} formatDate={fmt} emptyText={t("noData")} />
          <TrendChart
            title={t("hotFlashes")}
            points={flashes}
            max={Math.max(5, ...flashes.map((p) => p.value ?? 0))}
            kind="bar"
            summary={summary(t("hotFlashes"), flashes)}
            formatDate={fmt}
            emptyText={t("noData")}
          />
        </Card>
        {counts.length ? (
          <Card className="flex flex-col gap-3">
            <h3 className="text-lg font-semibold">{t("symptomDays")}</h3>
            <ul className="flex flex-col gap-2">
              {counts.map(({ symptom, days }) => (
                <li key={symptom} className="flex items-center gap-3">
                  <span className="w-40 shrink-0">{tc(`symptom.${symptom}`)}</span>
                  <span className="h-3 flex-1 overflow-hidden rounded-full bg-border" aria-hidden>
                    <span className="block h-full rounded-full bg-primary" style={{ width: `${(days / range) * 100}%` }} />
                  </span>
                  <span className="w-20 text-right">{t("symptomDaysValue", { count: days })}</span>
                </li>
              ))}
            </ul>
          </Card>
        ) : null}
      </section>

      <section aria-labelledby="discoveries-title" className="flex flex-col gap-3">
        <h2 id="discoveries-title" className="flex items-center gap-2 text-2xl font-semibold">
          <Lightbulb className="size-6 text-secondary-ink" aria-hidden /> {ti("discoveriesTitle")}
        </h2>
        <Card className="flex flex-col gap-4">
          {loggedDays < MIN_DAYS ? (
            <p>{ti("needMore", { days: loggedDays })}</p>
          ) : correlations.length ? (
            <>
              <ul className="flex flex-col gap-4">
                {correlations.map((c) => (
                  <li key={c.key} className="flex flex-col gap-1">
                    <p>{ti(`correlation.${c.key}`, { with: formatDecimal(c.withAvg, locale), without: formatDecimal(c.withoutAvg, locale) })}</p>
                    <p className="text-muted">{ti("basedOn", { withDays: c.withDays, withoutDays: c.withoutDays })}</p>
                  </li>
                ))}
              </ul>
              <p className="font-semibold">{ti("disclaimer")}</p>
            </>
          ) : (
            <p>{ti("none")}</p>
          )}
        </Card>
      </section>

      <Card className="flex flex-col gap-3">
        <h2 className="flex items-center gap-2 text-2xl font-semibold">
          <NotebookPen className="size-6 text-primary" aria-hidden /> {ti("reportTitle")}
        </h2>
        <p>{ti("reportCardText")}</p>
        <Button asChild variant="outline" size="full">
          <Link href="/sentir/relatorio">{ti("reportCta")}</Link>
        </Button>
      </Card>

      <Card className="flex flex-col gap-3">
        <h2 className="flex items-center gap-2 text-2xl font-semibold">
          <FileDown className="size-6 text-primary" aria-hidden /> {ti("doctorTitle")}
        </h2>
        <p>{ti("doctorText")}</p>
        <Button asChild variant="outline" size="full">
          <a href="/api/relatorio-medico" download>
            {ti("doctorCta")}
          </a>
        </Button>
      </Card>
    </>
  );
}
