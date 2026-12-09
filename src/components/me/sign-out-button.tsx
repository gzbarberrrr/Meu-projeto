"use client";

import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { signOut } from "@/app/[locale]/(auth)/actions";
import { QUEUE_KEY } from "@/lib/checkin/queue";

/** Apaga do aparelho o que é pessoal (páginas guardadas offline e registos por enviar) antes de sair. */
export function clearPersonalCache() {
  try {
    navigator.serviceWorker?.controller?.postMessage("clear-pages");
    localStorage.removeItem(QUEUE_KEY);
  } catch {
    // nada a limpar
  }
}

export function SignOutButton() {
  const t = useTranslations("Me");
  return (
    <form action={signOut} onSubmit={clearPersonalCache}>
      <Button type="submit" variant="ghost" size="full">
        {t("signOut")}
      </Button>
    </form>
  );
}
