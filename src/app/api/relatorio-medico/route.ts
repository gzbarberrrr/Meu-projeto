import { awardAchievements } from "@/server/achievements";
import { NextResponse } from "next/server";
import { createTranslator } from "next-intl";
import ptPT from "../../../../messages/pt-PT.json";
import ptBR from "../../../../messages/pt-BR.json";
import { createClient } from "@/lib/supabase/server";
import { addDays } from "@/lib/dates";
import { ageOn, parseIsoDate } from "@/lib/age";
import { formatDecimal, formatIsoDate } from "@/lib/format";
import { findCorrelations, type Correlation } from "@/lib/insights/correlations";
import { buildDoctorReport, doctorRange } from "@/lib/pdf/doctor-report";
import { loadInsightDays } from "@/server/insights/data";
import { getAppProfile, profileToday } from "@/server/app/profile";

export const dynamic = "force-dynamic";

const MESSAGES = { "pt-PT": ptPT, "pt-BR": ptBR } as const;
type Loose = (key: string, values?: Record<string, string | number>) => string;

/** PDF para levar à consulta: os registos dos últimos 3 meses (lidos com a sessão dela). Sem IA. */
export async function GET() {
  const profile = await getAppProfile();
  if (!profile) return NextResponse.json({ error: "sem sessão" }, { status: 401 });
  const locale = profile.locale === "pt-BR" ? "pt-BR" : "pt-PT";
  const today = profileToday(profile);
  const { from, to } = doctorRange(today);
  const supabase = await createClient();
  const [days, { data: periods }, { data: weights }] = await Promise.all([
    loadInsightDays(supabase, profile.id, from, to),
    supabase.from("checkins").select("date, period_today").eq("user_id", profile.id).gte("date", from).lte("date", to),
    profile.hide_weight
      ? Promise.resolve({ data: [] as { date: string; weight_kg: number | null }[] })
      : supabase.from("weight_logs").select("date, weight_kg").eq("user_id", profile.id).gte("date", from).lte("date", to).order("date"),
  ]);
  const periodByDate = new Map((periods ?? []).map((p) => [p.date as string, p.period_today as boolean | null]));
  const correlations = findCorrelations(days.filter((d) => d.date >= addDays(today, -27)));

  const m = MESSAGES[locale];
  const t = createTranslator({ locale, messages: m, namespace: "DoctorPdf" }) as unknown as Loose;
  const ti = createTranslator({ locale, messages: m, namespace: "Insights" }) as unknown as Loose;
  const birth = profile.birth_date ? parseIsoDate(profile.birth_date) : null;

  const pdf = await buildDoctorReport(
    {
      from,
      to,
      name: profile.name,
      age: birth ? ageOn(birth, new Date(`${today}T12:00:00`)) : null,
      phase: profile.phase,
      hrt: profile.hrt,
      days: days.map((d) => ({ ...d, period: periodByDate.get(d.date) ?? null })),
      weights: (weights ?? []).filter((w) => w.weight_kg != null).map((w) => ({ date: w.date as string, weight: Number(w.weight_kg) })),
      correlations,
    },
    {
      t,
      phaseName: (p) => (m.Phase as Record<string, string>)[p] ?? p,
      symptomName: (s) => (m.Checkin.symptom as Record<string, string>)[s] ?? s,
      correlationText: (c: Correlation) => ti(`correlation.${c.key}`, { with: formatDecimal(c.withAvg, locale), without: formatDecimal(c.withoutAvg, locale) }),
      formatDate: (d) => formatIsoDate(d, locale),
      formatNumber: (n) => formatDecimal(n, locale),
      today,
    },
  );
  await awardAchievements(profile.id, today, ["first_doctor_export"]);
  return new Response(Buffer.from(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${t("filename")}-${today}.pdf"`,
      "Cache-Control": "private, no-store",
    },
  });
}
