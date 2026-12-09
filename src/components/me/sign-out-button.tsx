"use client";

import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { signOut } from "@/app/[locale]/(auth)/actions";
import { QUEUE_KEY } from "@/lib/checkin/queue";
import { SHOPPING_KEY_PREFIX } from "@/components/eat/shopping-list";

/** Apaga do aparelho o que é pessoal (páginas guardadas offline e registos por enviar) antes de sair. */
export function clearPersonalCache() {
  try {
    navigator.serviceWorker?.controller?.postMessage("clear-pages");
    localStorage.removeItem(QUEUE_KEY);
    for (const key of Object.keys(localStorage)) if (key.startsWith(SHOPPING_KEY_PREFIX)) localStorage.removeItem(key);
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
