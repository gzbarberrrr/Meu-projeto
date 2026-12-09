import { setRequestLocale } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
import { Logo } from "@/components/brand/logo";
import { OnboardingFlow } from "@/components/onboarding/onboarding-flow";
import { createClient } from "@/lib/supabase/server";
import { fromRow, type CheckinRow } from "@/lib/checkin/schema";
import { formatNumber } from "@/lib/format";
import { getAppProfile, getTargetsFor, profileToday } from "@/server/app/profile";
import { getDayPlan } from "@/server/app/day";
import { askPeriodFor } from "@/lib/checkin/schema";
import type { Locale } from "@/i18n/routing";

export default async function OnboardingPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const loc = locale as Locale;
  const profile = await getAppProfile();
  if (!profile) redirect({ href: "/entrar", locale });
  if (profile!.onboarding_completed_at) redirect({ href: "/hoje", locale });
  const p = profile!;
  const today = profileToday(p);
  const supabase = await createClient();
  const [{ data: row }, targets, plan] = await Promise.all([
    supabase.from("checkins").select("*").eq("user_id", p.id).eq("date", today).maybeSingle<CheckinRow>(),
    getTargetsFor(p.id, today),
    getDayPlan(p.id, today, loc),
  ]);
  return (
    <>
      <header className="mx-auto flex max-w-xl px-5 pt-6">
        <Logo />
      </header>
      <main id="conteudo" className="mx-auto max-w-xl px-5 py-8">
        <OnboardingFlow
          name={p.name}
          date={today}
          initial={row ? fromRow(row) : null}
          askPeriod={askPeriodFor(p.phase)}
          askHrt={p.hrt === "yes"}
          targets={targets ? { kcal: formatNumber(targets.kcal, loc), protein: formatNumber(targets.protein_g, loc) } : null}
          meals={plan.meals}
          workouts={plan.workouts}
        />
      </main>
    </>
  );
}
