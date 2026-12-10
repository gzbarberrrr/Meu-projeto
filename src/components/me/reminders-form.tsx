"use client";

import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { Input } from "@/components/ui/input";
import { requestPush } from "@/lib/push";
import { savePushSubscription, saveReminders } from "@/server/app/settings";
import type { ReminderKey, Reminders } from "@/server/app/profile";
import { DEFAULT_TIMES as DEFAULT_TIME } from "@/lib/notifications/plan";
import { SwitchRow } from "./switch-row";

const KEYS: ReminderKey[] = ["checkin", "workout", "dinner", "water", "bedtime", "weekly_report"];

export function RemindersForm({ initial }: { initial: Reminders }) {
  const t = useTranslations("Me");
  const to = useTranslations("Onboarding");
  const [values, setValues] = useState(() => Object.fromEntries(KEYS.map((k) => [k, initial[k] ?? { on: false, time: DEFAULT_TIME[k] }])) as Record<ReminderKey, { on: boolean; time: string }>);
  const [notice, setNotice] = useState<string | null>(null);
  const [, start] = useTransition();

  const update = async (key: ReminderKey, next: { on: boolean; time: string }) => {
    if (next.on && !values[key].on) {
      const res = await requestPush();
      if (res.status !== "granted") {
        setNotice(res.status === "denied" ? to("reminderDenied") : to("reminderUnsupported"));
        return;
      }
      if (res.subscription) await savePushSubscription(res.subscription);
    }
    setValues((v) => ({ ...v, [key]: next }));
    await saveReminders({ [key]: next });
  };

  return (
    <div className="flex flex-col gap-5">
      {KEYS.map((k) => (
        <div key={k} className="flex flex-col gap-2">
          <SwitchRow label={t(`reminderNames.${k}`)} checked={values[k].on} onChange={(on) => update(k, { ...values[k], on })} />
          {values[k].on ? (
            <label className="flex items-center gap-3">
              <span>{t("reminderAt")}</span>
              <Input type="time" value={values[k].time} className="max-w-40" onChange={(e) => start(() => update(k, { on: true, time: e.target.value }))} />
            </label>
          ) : null}
        </div>
      ))}
      {notice ? <p role="status">{notice}</p> : null}
      <p className="text-muted">{t("remindersNote")}</p>
    </div>
  );
}
