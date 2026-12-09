import { getTranslations, setRequestLocale } from "next-intl/server";
import { Logo } from "@/components/brand/logo";
import { RetryButton } from "./retry-button";

/** Guardada pelo service worker na instalação; aparece quando não há rede. */
export default async function OfflinePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("Offline");
  return (
    <main id="conteudo" className="mx-auto flex max-w-md flex-col gap-6 px-5 py-12">
      <Logo />
      <h1 className="text-3xl font-semibold">{t("title")}</h1>
      <p>{t("text")}</p>
      <RetryButton label={t("retry")} />
    </main>
  );
}
