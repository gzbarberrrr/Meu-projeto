import { getTranslations, setRequestLocale } from "next-intl/server";
import { ArrowLeft, Sparkles } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Card } from "@/components/ui/card";
import { TrackOnMount } from "@/components/analytics/track-on-mount";
import { createClient } from "@/lib/supabase/server";
import { formatIsoDate } from "@/lib/format";
import { getAppProfile } from "@/server/app/profile";

interface ReportRow {
  id: number;
  week_start: string;
  text: string;
  data: { title?: string; suggestion?: string; source?: "ai" | "template" } | null;
}

/** Relatório semanal: o mais recente em destaque e os anteriores por baixo. */
export default async function WeeklyReportPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const profile = (await getAppProfile())!;
  const t = await getTranslations("Insights");
  const supabase = await createClient();
  const { data } = await supabase
    .from("insights")
    .select("id, week_start, text, data")
    .eq("user_id", profile.id)
    .eq("kind", "weekly_report")
    .order("week_start", { ascending: false })
    .limit(12);
  const reports = (data ?? []) as ReportRow[];
  const [latest, ...previous] = reports;

  return (
    <>
      <TrackOnMount event="weekly_report_open" />
      <Link href="/sentir" className="inline-flex min-h-touch w-fit items-center gap-2 font-semibold text-primary">
        <ArrowLeft className="size-5" aria-hidden /> {t("back")}
      </Link>
      <h1 className="text-3xl font-semibold">{t("reportTitle")}</h1>
      {!latest ? (
        <Card>
          <p>{t("reportEmpty")}</p>
        </Card>
      ) : (
        <Card className="flex flex-col gap-4">
          <p className="text-muted">{t("reportWeek", { date: formatIsoDate(latest.week_start, locale) })}</p>
          <h2 className="text-2xl font-semibold">{latest.data?.title ?? t("reportTitle")}</h2>
          <p className="whitespace-pre-line">{latest.text}</p>
          {latest.data?.suggestion ? (
            <div className="flex flex-col gap-1 rounded-xl bg-primary/10 p-4">
              <h3 className="flex items-center gap-2 font-semibold">
                <Sparkles className="size-5 text-primary" aria-hidden /> {t("reportSuggestion")}
              </h3>
              <p>{latest.data.suggestion}</p>
            </div>
          ) : null}
          {latest.data?.source === "ai" ? <p className="text-muted">{t("reportAi")}</p> : null}
        </Card>
      )}
      {previous.length ? (
        <section aria-labelledby="anteriores" className="flex flex-col gap-3">
          <h2 id="anteriores" className="text-2xl font-semibold">
            {t("reportPrevious")}
          </h2>
          {previous.map((r) => (
            <details key={r.id} className="rounded-xl border border-border bg-surface p-4">
              <summary className="min-h-touch cursor-pointer content-center font-semibold">
                {t("reportWeek", { date: formatIsoDate(r.week_start, locale) })}
              </summary>
              <p className="mt-2 whitespace-pre-line">{r.text}</p>
              {r.data?.suggestion ? <p className="mt-2 text-muted">{r.data.suggestion}</p> : null}
            </details>
          ))}
        </section>
      ) : null}
    </>
  );
}
