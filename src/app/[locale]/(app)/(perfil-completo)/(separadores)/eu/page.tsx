import { getTranslations, setRequestLocale } from "next-intl/server";
import { localePrefix } from "@/i18n/locales";
import { BookOpen, Download, HeartHandshake, Mail } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { TrendChart } from "@/components/feel/trend-chart";
import { ProfileForm } from "@/components/me/profile-form";
import { WeightForm } from "@/components/me/weight-form";
import { RemindersForm } from "@/components/me/reminders-form";
import { DeleteAccount } from "@/components/me/delete-account";
import { PreferenceSwitch, PrivacySwitches } from "@/components/me/privacy-switches";
import { LocaleSwitcher } from "@/components/layout/locale-switcher";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { SignOutButton } from "@/components/me/sign-out-button";
import { createClient } from "@/lib/supabase/server";
import { ageOn, parseIsoDate } from "@/lib/age";
import { calculateTargets, canChooseWeightLoss } from "@/lib/nutrition/targets";
import { formatDecimal, formatIsoDate, formatNumber } from "@/lib/format";
import { getAppProfile, getTargetsFor, profileToday } from "@/server/app/profile";
import { setProfileLocale } from "@/server/app/me";
import { ConversationList } from "@/components/ai/conversation-list";
import { listConversations } from "@/server/ai/assistant/conversations";
import { AchievementList } from "@/components/growth/achievement-list";
import { listAchievements } from "@/server/achievements";
import { ReferralCard } from "@/components/growth/referral-card";
import { referralSummary } from "@/server/referrals";
import { canUseServerStorage } from "@/server/quiz/sessions";
import { publicEnv } from "@/lib/env";
import { getCurrentUser, isAdminUser } from "@/lib/auth/session";
import { getNutritionist } from "@/config/site";
import type { Locale } from "@/i18n/routing";

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-3">
      <h2 id={id} className="text-2xl font-semibold">
        {title}
      </h2>
      <Card className="flex flex-col gap-5">{children}</Card>
    </section>
  );
}

export default async function MePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("Me");
  const p = (await getAppProfile())!;
  const today = profileToday(p);
  const supabase = await createClient();
  const ta = await getTranslations("Assistant");
  const tach = await getTranslations("Achievements");
  const tr = await getTranslations("Referral");
  const tl = await getTranslations("Learn");
  const tad = await getTranslations("Admin");
  const admin = isAdminUser((await getCurrentUser()).user);
  const [targets, { data: weights }, { data: consents }, { data: sub }, conversations, achievements] = await Promise.all([
    getTargetsFor(p.id, today),
    supabase.from("weight_logs").select("date, weight_kg, waist_cm").eq("user_id", p.id).order("date"),
    supabase.from("consents").select("kind, granted, created_at").eq("user_id", p.id).order("created_at", { ascending: false }),
    supabase.from("subscriptions").select("status, plan, current_period_end, trial_end, cancel_at_period_end").eq("user_id", p.id).maybeSingle(),
    listConversations(),
    listAchievements(supabase, p.id, locale),
  ]);
  const referral = canUseServerStorage() ? await referralSummary(p.id).catch(() => null) : null;
  const inviteUrl = referral?.code ? `${publicEnv.siteUrl}${localePrefix(locale)}/convite/${referral.code}` : null;
  const logs = (weights ?? []).map((w) => ({ date: w.date as string, weight: w.weight_kg == null ? null : Number(w.weight_kg), waist: w.waist_cm == null ? null : Number(w.waist_cm) }));
  const lastWeight = [...logs].reverse().find((l) => l.weight != null);
  const latestConsent = (kind: string) => (consents ?? []).find((c) => c.kind === kind);
  const n = (v: number) => formatNumber(v, locale);

  // Explicação: a mesma função que gravou as metas, com os mesmos dados.
  const birth = p.birth_date ? parseIsoDate(p.birth_date) : null;
  const explanation =
    targets && birth && p.height_cm && p.activity_level && p.goal && lastWeight?.weight
      ? calculateTargets({
          ageYears: ageOn(birth, parseIsoDate(today)!),
          heightCm: Number(p.height_cm),
          weightKg: lastWeight.weight,
          activityLevel: p.activity_level,
          goal: p.goal,
        }).explanation
      : null;
  const weightLossAllowed = !lastWeight?.weight || !p.height_cm || canChooseWeightLoss(lastWeight.weight, Number(p.height_cm));
  const maxBirth = new Date();
  maxBirth.setFullYear(maxBirth.getFullYear() - 18);

  const subState = !sub
    ? "none"
    : sub.status === "trialing"
      ? "trialing"
      : sub.status === "active" && sub.cancel_at_period_end
        ? "canceling"
        : sub.status === "active"
          ? "active"
          : sub.status === "past_due" || sub.status === "unpaid"
            ? "past_due"
            : "none";
  const subDate = sub ? (subState === "trialing" ? (sub.trial_end ?? sub.current_period_end) : sub.current_period_end) : null;

  // Pessoas reais por trás da app: só aparece o que estiver configurado (nada inventado).
  const supportEmail = process.env.SUPPORT_EMAIL?.trim() || process.env.PRIVACY_EMAIL?.trim() || null;
  const nutritionist = getNutritionist();
  const nutritionistQuote = nutritionist?.quote?.[locale as Locale] ?? nutritionist?.quote?.["pt-PT"];

  const weightPoints = logs.filter((l) => l.weight != null).slice(-30).map((l) => ({ date: l.date, value: l.weight }));
  const wVals = weightPoints.map((w) => w.value as number);

  return (
    <>
      <h1 className="text-3xl font-semibold">{t("title")}</h1>
      {admin ? (
        <Link href="/admin" className="inline-flex min-h-touch w-fit items-center font-semibold text-primary underline underline-offset-4">
          {tad("title")}
        </Link>
      ) : null}

      <Card className="flex flex-col gap-3">
        <h2 className="flex items-center gap-2 text-2xl font-semibold">
          <BookOpen className="size-6 text-primary" aria-hidden /> {tl("title")}
        </h2>
        <p>{tl("entryText")}</p>
        <Button asChild variant="outline" size="full">
          <Link href="/eu/aprender">{tl("entryCta")}</Link>
        </Button>
      </Card>

      {nutritionist || supportEmail ? (
        <Card className="flex flex-col gap-3" data-testid="me-people">
          <h2 className="flex items-center gap-2 text-2xl font-semibold">
            <HeartHandshake className="size-6 text-primary" aria-hidden /> {t("people.title")}
          </h2>
          {nutritionist ? (
            <div className="flex items-start gap-3">
              {nutritionist.photoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={nutritionist.photoUrl} alt="" className="size-16 shrink-0 rounded-full object-cover" />
              ) : null}
              <div className="flex flex-col gap-1">
                <p className="font-semibold">{nutritionist.name}</p>
                <p className="text-muted">{nutritionist.credential}</p>
                <p>{t("people.nutritionist")}</p>
                {nutritionistQuote ? <blockquote className="border-l-4 border-primary/40 pl-3 italic">{nutritionistQuote}</blockquote> : null}
              </div>
            </div>
          ) : null}
          {supportEmail ? (
            <>
              <p>{t("people.contactText")}</p>
              <Button asChild variant="outline" size="full">
                <a href={`mailto:${supportEmail}`}>
                  <Mail className="size-5" aria-hidden /> {t("people.contactCta")}
                </a>
              </Button>
            </>
          ) : null}
        </Card>
      ) : null}

      <Section id="me-profile" title={t("sections.profile")}>
        <ProfileForm profile={p} weightLossAllowed={weightLossAllowed} maxBirthDate={maxBirth.toISOString().slice(0, 10)} />
      </Section>

      <Section id="me-targets" title={t("sections.targets")}>
        {targets ? (
          <>
            <p className="text-muted">{t("targetsIntro")}</p>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-3" data-testid="me-targets">
              <dt>{t("targets.kcal")}</dt>
              <dd className="text-right font-semibold" data-testid="target-kcal">{n(targets.kcal)} kcal</dd>
              <dt>{t("targets.protein")}</dt>
              <dd className="text-right font-semibold" data-testid="target-protein">{n(targets.protein_g)} g</dd>
              <dt>{t("targets.carbs")}</dt>
              <dd className="text-right font-semibold">{n(targets.carbs_g)} g</dd>
              <dt>{t("targets.fat")}</dt>
              <dd className="text-right font-semibold">{n(targets.fat_g)} g</dd>
              <dt>{t("targets.fiber")}</dt>
              <dd className="text-right font-semibold">{n(targets.fiber_g)} g</dd>
              <dt>{t("targets.calcium")}</dt>
              <dd className="text-right font-semibold">{n(targets.calcium_mg)} mg</dd>
              <dt>{t("targets.water")}</dt>
              <dd className="text-right font-semibold">{n(targets.water_ml)} ml</dd>
              <dt>{t("targets.steps")}</dt>
              <dd className="text-right font-semibold">{n(targets.steps)}</dd>
            </dl>
            {explanation ? (
              <details className="rounded-xl border border-border px-4">
                <summary className="flex min-h-touch cursor-pointer items-center font-semibold">{t("targetsHow")}</summary>
                <ul className="flex list-disc flex-col gap-2 pb-4 pl-6">
                  <li>{t("explain.bmr", { value: n(explanation.bmr) })}</li>
                  <li>{t("explain.tdee", { value: n(explanation.tdee), factor: formatDecimal(explanation.activityFactor, locale, 3) })}</li>
                  {explanation.deficitPct > 0 ? <li>{t("explain.deficit", { pct: formatDecimal(explanation.deficitPct * 100, locale) })}</li> : null}
                  {explanation.weightLossBlocked ? <li>{t("explain.blocked")}</li> : null}
                  <li>{t("explain.minimum")}</li>
                  <li>{t("explain.protein", { perKg: formatDecimal(explanation.proteinPerKg, locale) })}</li>
                </ul>
              </details>
            ) : null}
          </>
        ) : (
          <p>{t("targetsMissing")}</p>
        )}
        <PreferenceSwitch name="hide_calories" label={t("hideCalories")} checked={p.hide_calories} />
      </Section>

      <Section id="me-body" title={t("sections.body")}>
        <PreferenceSwitch name="hide_weight" label={t("hideWeight")} checked={p.hide_weight} />
        {!p.hide_weight ? (
          <>
            {weightPoints.length ? (
              <>
                <TrendChart
                  title={t("weightChart")}
                  points={weightPoints}
                  min={Math.floor(Math.min(...wVals) - 2)}
                  max={Math.ceil(Math.max(...wVals) + 2)}
                  kind="line"
                  summary={lastWeight ? t("weightLast", { value: formatDecimal(lastWeight.weight!, locale), date: formatIsoDate(lastWeight.date, locale) }) : null}
                  formatDate={(d) => formatIsoDate(d, locale)}
                  emptyText={t("weightEmpty")}
                />
              </>
            ) : (
              <p className="text-muted">{t("weightEmpty")}</p>
            )}
            <WeightForm today={today} />
          </>
        ) : null}
      </Section>

      <Section id="conquistas" title={tach("title")}>
        <AchievementList items={achievements} locale={locale} />
      </Section>

      <Section id="convidar" title={tr("title")}>
        <p>{tr("intro")}</p>
        {inviteUrl ? (
          <>
            <ReferralCard url={inviteUrl} />
            <p className="text-muted">{tr("stats", { joined: referral!.joined, rewarded: referral!.rewarded })}</p>
          </>
        ) : (
          <p className="text-muted">{tr("unavailable")}</p>
        )}
      </Section>

      <Section id="me-reminders" title={t("sections.reminders")}>
        <RemindersForm initial={p.reminders} />
        <PreferenceSwitch name="weekly_email" label={t("weeklyEmail")} checked={p.weekly_email} />
      </Section>

      <Section id="me-sub" title={t("sections.subscription")}>
        <p className="font-semibold">
          {sub?.plan ? `${t(`plan.${sub.plan}`)} · ` : ""}
          {t(`subscriptionStatus.${subState}`, { date: subDate ? formatIsoDate(subDate.slice(0, 10), locale) : "" })}
        </p>
        <form action="/api/stripe/portal" method="post">
          <input type="hidden" name="locale" value={locale} />
          <Button type="submit" variant="outline" size="full">
            {t("manageSubscription")}
          </Button>
        </form>
      </Section>

      <Section id="me-prefs" title={t("sections.preferences")}>
        <LocaleSwitcher persist={setProfileLocale} />
        <ThemeToggle />
      </Section>

      <Section id="conversas" title={ta("conversationsTitle")}>
        <ConversationList items={conversations} />
      </Section>

      <Section id="me-privacy" title={t("sections.privacy")}>
        <h3 className="text-lg font-semibold">{t("consentsTitle")}</h3>
        <PrivacySwitches marketing={latestConsent("marketing")?.granted === true} analytics={latestConsent("analytics")?.granted === true} ai={p.ai_enabled} />
        <div className="flex flex-col gap-1">
          <p className="font-semibold">{t("consent.health_data")}</p>
          {latestConsent("health_data")?.granted ? (
            <p className="text-muted">{t("consentSince", { date: formatIsoDate(String(latestConsent("health_data")!.created_at).slice(0, 10), locale) })}</p>
          ) : null}
          <p className="text-muted">{t("consentHealthNote")}</p>
        </div>
        <div className="flex flex-col gap-2">
          <Button asChild variant="outline" size="full">
            <a href="/api/conta/exportar" download>
              <Download aria-hidden /> {t("export")}
            </a>
          </Button>
          <Button asChild variant="outline" size="full">
            <a href="/api/conta/exportar?formato=pdf" download>
              <Download aria-hidden /> {t("exportPdf")}
            </a>
          </Button>
          <p className="text-muted">{t("exportHint")}</p>
        </div>
        <DeleteAccount />
      </Section>

      <SignOutButton />
    </>
  );
}
