"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { getAnalyticsConsent, setAnalyticsConsent } from "@/lib/analytics/client";

/** Pedido de consentimento para a analítica. "Aceitar" e "Recusar" com o mesmo peso. */
export function ConsentBanner() {
  const t = useTranslations("Consent");
  // Aberto no HTML do servidor; o script do <head> esconde-o logo se já houver resposta.
  const [open, setOpen] = useState(true);

  useEffect(() => {
    const sync = () => {
      const answered = getAnalyticsConsent() !== null;
      document.documentElement.toggleAttribute("data-consent", answered);
      setOpen(!answered);
    };
    sync();
    window.addEventListener("np-consent-change", sync);
    return () => window.removeEventListener("np-consent-change", sync);
  }, []);

  if (!open) return null;
  return (
    <section
      role="region"
      aria-labelledby="consent-title"
      data-consent-banner=""
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface px-5 py-5 shadow-[0_-4px_16px_rgb(0_0_0/0.08)]"
    >
      <div className="mx-auto flex max-w-3xl flex-col gap-3">
        <h2 id="consent-title" className="text-xl font-semibold">
          {t("title")}
        </h2>
        <p>
          {t("text")}{" "}
          <Link href="/privacidade" className="inline-flex min-h-touch items-center font-semibold text-primary underline underline-offset-4">
            {t("more")}
          </Link>
        </p>
        <div className="grid grid-cols-2 gap-3">
          <Button variant="outline" onClick={() => setAnalyticsConsent("denied")}>
            {t("decline")}
          </Button>
          <Button variant="outline" onClick={() => setAnalyticsConsent("granted")}>
            {t("accept")}
          </Button>
        </div>
      </div>
    </section>
  );
}
