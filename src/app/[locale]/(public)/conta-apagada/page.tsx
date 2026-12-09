import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";

export default async function DeletedPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("Deleted");
  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-3xl font-semibold">{t("title")}</h1>
      <p>{t("text")}</p>
      <Button asChild size="full">
        <Link href="/">{t("home")}</Link>
      </Button>
    </div>
  );
}
