"use client";

import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { BatteryLow } from "lucide-react";
import { useRouter } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { lowEnergyDay } from "@/server/plans/actions";

/** "Dia sem energia": troca o treino de força de hoje por um treino suave de 10 minutos (secção 9.4). */
export function LowEnergyButton() {
  const t = useTranslations("Move");
  const router = useRouter();
  const [pending, start] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  return (
    <div className="flex flex-col gap-2">
      <Button
        variant="outline"
        size="full"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const res = await lowEnergyDay();
            setMessage(res.ok ? t("lowEnergyDone") : t("lowEnergyNone"));
            router.refresh();
          })
        }
      >
        <BatteryLow aria-hidden /> {t("lowEnergy")}
      </Button>
      <p className="text-muted" aria-live="polite">
        {message ?? t("lowEnergyHelp")}
      </p>
    </div>
  );
}
