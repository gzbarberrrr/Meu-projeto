"use client";

import { useOptimistic, useTransition } from "react";
import { useTranslations } from "next-intl";
import { Minus, Plus } from "lucide-react";
import { useRouter } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { addWater } from "@/server/app/checkins";

export function WaterButtons({ ml }: { ml: number }) {
  const t = useTranslations("Today");
  const router = useRouter();
  const [optimistic, setOptimistic] = useOptimistic(ml);
  const [, start] = useTransition();
  const change = (delta: number) =>
    start(async () => {
      setOptimistic(Math.max(0, optimistic + delta));
      const res = await addWater(delta);
      if (res.ok) router.refresh();
    });
  return (
    <div className="flex gap-2">
      <Button type="button" variant="outline" aria-label={t("removeWater")} disabled={optimistic <= 0} onClick={() => change(-250)}>
        <Minus aria-hidden />
      </Button>
      <Button type="button" variant="outline" aria-label={t("addWater")} onClick={() => change(250)}>
        <Plus aria-hidden />
      </Button>
    </div>
  );
}
