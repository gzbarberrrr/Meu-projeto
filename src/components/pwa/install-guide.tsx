"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { track } from "@/lib/analytics/client";
import { Download, Share, MoreVertical, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

type Platform = "ios" | "android" | "other";

function detectPlatform(): Platform {
  const ua = navigator.userAgent;
  if (/iPhone|iPad|iPod/i.test(ua) || (ua.includes("Mac") && navigator.maxTouchPoints > 1)) return "ios";
  if (/Android/i.test(ua)) return "android";
  return "other";
}

function isStandalone() {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

export function InstallGuide() {
  const t = useTranslations("Install");
  const [installed, setInstalled] = useState(false);
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    const standalone = isStandalone();
    // Só no browser: depende de como a app foi aberta.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setInstalled(standalone);
    // No iPhone não há evento de instalação: conta a primeira abertura a partir do ecrã inicial.
    if (standalone) {
      try {
        if (!localStorage.getItem("np-install-tracked")) {
          localStorage.setItem("np-install-tracked", "1");
          track("app_install", { platform: detectPlatform() });
        }
      } catch {
        // sem armazenamento
      }
    }
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setInstalled(true);
      try {
        localStorage.setItem("np-install-tracked", "1");
      } catch {
        // sem armazenamento
      }
      track("app_install", { platform: detectPlatform() });
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (installed) {
    return (
      <Card className="flex items-center gap-3">
        <CheckCircle2 className="size-6 text-success-ink" aria-hidden />
        <p>{t("installed")}</p>
      </Card>
    );
  }

  const ios = (
    <Card key="ios">
      <h2 className="mb-4 flex items-center gap-2 text-xl font-semibold">
        <Share className="size-6" aria-hidden /> {t("iosTitle")}
      </h2>
      <ol className="list-decimal space-y-3 pl-6">
        <li>{t("iosStep1")}</li>
        <li>{t("iosStep2")}</li>
        <li>{t("iosStep3")}</li>
        <li>{t("iosStep4")}</li>
      </ol>
    </Card>
  );

  const android = (
    <Card key="android" data-install-android="">
      <h2 className="mb-4 flex items-center gap-2 text-xl font-semibold">
        <MoreVertical className="size-6" aria-hidden /> {t("androidTitle")}
      </h2>
      {deferred ? (
        <Button
          size="full"
          className="mb-4"
          onClick={async () => {
            await deferred.prompt();
            await deferred.userChoice;
            setDeferred(null);
          }}
        >
          <Download aria-hidden /> {t("installButton")}
        </Button>
      ) : null}
      <ol className="list-decimal space-y-3 pl-6">
        <li>{t("androidStep1")}</li>
        <li>{t("androidStep2")}</li>
        <li>{t("androidStep3")}</li>
        <li>{t("androidStep4")}</li>
      </ol>
    </Card>
  );

  // As instruções do aparelho dela aparecem primeiro: o script do <head> marca os Android
  // antes da primeira pintura e o CSS troca a ordem, sem a página saltar.
  return <div className="flex flex-col gap-6">{[ios, android]}</div>;
}
