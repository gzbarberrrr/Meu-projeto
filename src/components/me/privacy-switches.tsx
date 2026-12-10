"use client";

import { useTranslations } from "next-intl";
import { setAnalyticsConsent } from "@/lib/analytics/client";
import { setConsent } from "@/server/app/me";
import { setPreference } from "@/server/app/settings";
import { SwitchRow } from "./switch-row";

export function PrivacySwitches({ marketing, analytics, ai }: { marketing: boolean; analytics: boolean; ai: boolean }) {
  const t = useTranslations("Me");
  return (
    <div className="flex flex-col gap-5">
      <SwitchRow label={t("consent.marketing")} checked={marketing} onChange={(v) => setConsent("marketing", v)} />
      <SwitchRow
        label={t("consent.analytics")}
        checked={analytics}
        onChange={async (v) => {
          setAnalyticsConsent(v ? "granted" : "denied");
          return setConsent("analytics", v);
        }}
      />
      <SwitchRow label={t("aiFeatures")} hint={t("aiFeaturesHint")} checked={ai} onChange={(v) => setPreference("ai_enabled", v)} />
    </div>
  );
}

export function PreferenceSwitch({ name, label, checked }: { name: "hide_calories" | "hide_weight" | "weekly_email"; label: string; checked: boolean }) {
  return <SwitchRow label={label} checked={checked} onChange={(v) => setPreference(name, v)} />;
}
