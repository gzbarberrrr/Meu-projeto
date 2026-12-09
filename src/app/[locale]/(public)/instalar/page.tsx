import { getTranslations, setRequestLocale } from "next-intl/server";
import { InstallGuide } from "@/components/pwa/install-guide";

export async function generateMetadata() {
  const t = await getTranslations("Install");
  return { title: t("title") };
}

export default async function InstallPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("Install");
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-3xl font-semibold">{t("title")}</h1>
      <p>{t("intro")}</p>
      <InstallGuide />
    </div>
  );
}
