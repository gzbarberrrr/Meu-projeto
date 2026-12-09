import { getTranslations, setRequestLocale } from "next-intl/server";
import { UtensilsCrossed } from "lucide-react";
import { Card } from "@/components/ui/card";

/** Estado vazio honesto até o motor de planos chegar (fase 4). Nada de dados simulados. */
export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("Eat");
  return (
    <>
      <h1 className="text-3xl font-semibold">{t("title")}</h1>
      <Card className="flex flex-col items-center gap-4 py-10 text-center">
        <UtensilsCrossed className="size-12 text-secondary-ink" aria-hidden />
        <p>{t("empty")}</p>
      </Card>
    </>
  );
}
