"use client";

import { useTranslations } from "next-intl";
import { MessageCircleQuestion } from "lucide-react";
import { Link, usePathname } from "@/i18n/navigation";

/** Botão flutuante "Tens uma dúvida?" nos separadores, por cima da navegação inferior. */
export function AskButton() {
  const t = useTranslations("Assistant");
  const pathname = usePathname();
  if (pathname.startsWith("/eu")) return null;
  return (
    <Link
      href="/pergunta"
      className="fixed bottom-[calc(5rem+env(safe-area-inset-bottom))] right-4 z-30 inline-flex min-h-touch items-center gap-2 rounded-full bg-primary px-5 py-3 font-semibold text-primary-foreground shadow-lg hover:bg-primary/90"
    >
      <MessageCircleQuestion className="size-6" aria-hidden />
      {t("floating")}
    </Link>
  );
}
