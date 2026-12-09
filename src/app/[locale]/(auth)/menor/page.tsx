import { getTranslations, setRequestLocale } from "next-intl/server";

export default async function UnderAgePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("Auth");
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-3xl font-semibold">{t("underAgeTitle")}</h1>
      <p>{t("underAgeText")}</p>
    </div>
  );
}
