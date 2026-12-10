"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Copy, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { track } from "@/lib/analytics/client";

/** Ligação de convite com partilhar (quando o telemóvel deixa) e copiar. */
export function ReferralCard({ url }: { url: string }) {
  const t = useTranslations("Referral");
  const [status, setStatus] = useState<string | null>(null);
  const [canShare, setCanShare] = useState(false);
  // Só no browser (evita diferenças entre o servidor e o primeiro desenho).
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setCanShare(typeof navigator.share === "function"), []);

  const share = async () => {
    try {
      await navigator.share({ title: "NutriPhase", text: t("shareText"), url });
      track("referral_sent", { method: "share" });
    } catch {
      // cancelado: não faz nada
    }
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setStatus(t("copied"));
      track("referral_sent", { method: "copy" });
    } catch {
      setStatus(null);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <label className="flex flex-col gap-2">
        <span className="font-semibold">{t("linkLabel")}</span>
        <Input readOnly value={url} onFocus={(e) => e.currentTarget.select()} />
      </label>
      <div className="flex flex-wrap gap-3">
        {canShare ? (
          <Button type="button" onClick={share}>
            <Share2 className="size-5" aria-hidden /> {t("share")}
          </Button>
        ) : null}
        <Button type="button" variant="outline" onClick={copy}>
          <Copy className="size-5" aria-hidden /> {t("copy")}
        </Button>
      </div>
      <p role="status" aria-live="polite">
        {status}
      </p>
    </div>
  );
}
