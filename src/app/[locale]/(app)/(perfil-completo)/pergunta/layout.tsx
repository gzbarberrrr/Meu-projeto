import { getTranslations } from "next-intl/server";
import { ArrowLeft } from "lucide-react";
import { Link } from "@/i18n/navigation";

/** "Pergunta à NutriPhase": ecrã próprio (sem a navegação inferior, para a caixa de texto ficar em baixo). */
export default async function AssistantLayout({ children }: { children: React.ReactNode }) {
  const t = await getTranslations("Assistant");
  return (
    <main id="conteudo" className="mx-auto flex min-h-dvh max-w-3xl flex-col gap-5 px-5 pt-4">
      <nav className="flex flex-wrap items-center justify-between gap-2">
        <Link href="/hoje" className="inline-flex min-h-touch items-center gap-2 font-semibold text-primary">
          <ArrowLeft className="size-5" aria-hidden /> {t("back")}
        </Link>
        <Link href="/eu#conversas" className="inline-flex min-h-touch items-center font-semibold text-primary underline underline-offset-4">
          {t("history")}
        </Link>
      </nav>
      {children}
    </main>
  );
}
