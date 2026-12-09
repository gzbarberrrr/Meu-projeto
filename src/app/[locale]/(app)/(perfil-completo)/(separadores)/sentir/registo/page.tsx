import { getTranslations, setRequestLocale } from "next-intl/server";
import { ChevronLeft } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { CheckinForm } from "@/components/checkin/checkin-form";
import { createClient } from "@/lib/supabase/server";
import { addDays, isIsoDate } from "@/lib/dates";
import { askPeriodFor, fromRow, type CheckinRow } from "@/lib/checkin/schema";
import { formatIsoDay } from "@/lib/format";
import { getAppProfile, profileToday } from "@/server/app/profile";

export default async function CheckinPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ data?: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { data: requested } = await searchParams;
  const t = await getTranslations("Checkin");
  const tc = await getTranslations("Common");
  const profile = (await getAppProfile())!;
  const today = profileToday(profile);
  // Só hoje e os últimos 60 dias; nunca o futuro.
  const date = isIsoDate(requested) && requested <= today && requested >= addDays(today, -60) ? requested : today;
  const supabase = await createClient();
  const { data: row } = await supabase.from("checkins").select("*").eq("user_id", profile.id).eq("date", date).maybeSingle<CheckinRow>();

  return (
    <>
      <Link href="/sentir" className="inline-flex min-h-touch w-fit items-center gap-1 font-semibold text-primary">
        <ChevronLeft className="size-5" aria-hidden /> {tc("back")}
      </Link>
      <h1 className="text-3xl font-semibold">{date === today ? t("title") : t("titleOther", { date: formatIsoDay(date, locale) })}</h1>
      <CheckinForm key={date} date={date} initial={row ? fromRow(row) : null} askPeriod={askPeriodFor(profile.phase)} askHrt={profile.hrt === "yes"} />
    </>
  );
}
