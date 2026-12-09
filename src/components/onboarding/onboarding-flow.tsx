"use client";

import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { PartyPopper } from "lucide-react";
import { useRouter } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CheckinForm } from "@/components/checkin/checkin-form";
import { RedFlagNotice } from "@/components/checkin/red-flag-notice";
import { DayPlanList } from "@/components/app/day-plan-list";
import { track } from "@/lib/analytics/client";
import { pickTodayCard } from "@/lib/day/card";
import { requestPush } from "@/lib/push";
import type { Checkin } from "@/lib/checkin/schema";
import type { PlannedMeal, PlannedWorkout } from "@/lib/day/progress";
import type { RedFlag } from "@/lib/health/red-flags";
import { completeOnboarding, savePushSubscription, saveReminders } from "@/server/app/settings";

export interface OnboardingProps {
  name: string | null;
  date: string;
  initial: Checkin | null;
  askPeriod: "period" | "bleeding" | false;
  askHrt: boolean;
  targets: { kcal: string; protein: string } | null;
  meals: PlannedMeal[];
  workouts: PlannedWorkout[];
}

const TOTAL = 4;

/** Primeiras 24 horas (secção 8): registo → o teu dia → lembrete → fim. */
export function OnboardingFlow(props: OnboardingProps) {
  const t = useTranslations("Onboarding");
  const tc = useTranslations("Checkin");
  const tt = useTranslations("Tips");
  const tcommon = useTranslations("Common");
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [symptoms, setSymptoms] = useState<string[]>(props.initial?.symptoms ?? []);
  const [flags, setFlags] = useState<RedFlag[]>([]);
  const [time, setTime] = useState("08:30");
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const tip = pickTodayCard("morning", props.date, { symptoms });

  const finish = () =>
    start(async () => {
      await completeOnboarding();
      track("onboarding_complete", {});
      setStep(4);
    });

  const acceptReminder = () =>
    start(async () => {
      const res = await requestPush();
      if (res.status === "granted") {
        await saveReminders({ checkin: { on: true, time } });
        if (res.subscription) await savePushSubscription(res.subscription);
      } else {
        await saveReminders({ checkin: { on: false, time } });
        setNotice(res.status === "denied" ? t("reminderDenied") : t("reminderUnsupported"));
        return;
      }
      await completeOnboarding();
      track("onboarding_complete", { reminder: true });
      setStep(4);
    });

  return (
    <div className="flex flex-col gap-6">
      <p className="text-muted" aria-live="polite">
        {t("step", { current: step, total: TOTAL })}
      </p>
      <div className="h-2 overflow-hidden rounded-full bg-border" aria-hidden>
        <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${(step / TOTAL) * 100}%` }} />
      </div>

      {step === 1 ? (
        <>
          <h1 className="text-3xl font-semibold">{props.name ? t("hello", { name: props.name }) : t("helloNoName")}</h1>
          <CheckinForm
            date={props.date}
            initial={props.initial}
            askPeriod={props.askPeriod}
            askHrt={props.askHrt}
            submitLabel={tc("save")}
            onSaved={({ redFlags, checkin }) => {
              setFlags(redFlags);
              setSymptoms(checkin.symptoms ?? []);
              setStep(2);
              window.scrollTo({ top: 0 });
            }}
          />
        </>
      ) : null}

      {step === 2 ? (
        <>
          <h1 className="text-3xl font-semibold">{t("thanks")}</h1>
          <RedFlagNotice flags={flags} />
          <Card className="flex flex-col gap-2">
            <h2 className="text-xl font-semibold">{t("dayTipTitle")}</h2>
            <p>{tip.kind === "tip" && tip.symptom !== "general" ? tt(`${tip.symptom}.${tip.index}`) : t("dayTipDefault")}</p>
          </Card>
          {props.targets ? (
            <Card className="flex flex-col gap-2">
              <h2 className="text-xl font-semibold">{t("targetsTitle")}</h2>
              <p className="text-lg">{t("targetsLine", { kcal: props.targets.kcal, protein: props.targets.protein })}</p>
            </Card>
          ) : null}
          {props.meals.length || props.workouts.length ? (
            <DayPlanList meals={props.meals} workouts={props.workouts} />
          ) : (
            <Card>
              <p>{t("dayPlanSoon")}</p>
            </Card>
          )}
          <Button size="full" onClick={() => setStep(3)}>
            {tcommon("continue")}
          </Button>
        </>
      ) : null}

      {step === 3 ? (
        <>
          <h1 className="text-3xl font-semibold">{t("reminderTitle")}</h1>
          <p>{t("reminderText")}</p>
          <div className="flex flex-col gap-2">
            <Label htmlFor="reminder-time">{t("reminderTime")}</Label>
            <Input id="reminder-time" type="time" value={time} onChange={(e) => setTime(e.target.value)} className="max-w-40" />
          </div>
          {notice ? <p role="status">{notice}</p> : null}
          <div className="flex flex-col gap-3">
            {!notice ? (
              <Button size="full" disabled={pending} onClick={acceptReminder}>
                {t("reminderYes")}
              </Button>
            ) : null}
            <Button size="full" variant="outline" disabled={pending} onClick={finish}>
              {notice ? tcommon("continue") : t("reminderNo")}
            </Button>
          </div>
        </>
      ) : null}

      {step === 4 ? (
        <>
          <PartyPopper className="size-12 text-primary" aria-hidden />
          <h1 className="text-3xl font-semibold">{t("doneTitle")}</h1>
          <p>{t("doneText")}</p>
          <Button size="full" onClick={() => router.replace("/hoje")}>
            {t("start")}
          </Button>
        </>
      ) : null}
    </div>
  );
}
