import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";

export default async function UnsubscribedPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ invalido?: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { invalido } = await searchParams;
  const t = await getTranslations("Unsubscribed");
  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-3xl font-semibold">{invalido ? t("invalid") : t("title")}</h1>
      <p>{invalido ? t("invalidText") : t("text")}</p>
      <Button asChild size="full">
        <Link href="/">{t("home")}</Link>
      </Button>
    </div>
  );
}
