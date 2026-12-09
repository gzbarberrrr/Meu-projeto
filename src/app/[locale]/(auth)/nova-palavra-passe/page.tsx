import { getTranslations, setRequestLocale } from "next-intl/server";
import { NewPasswordForm } from "@/components/auth/other-forms";

export async function generateMetadata() {
  const t = await getTranslations("Auth");
  return { title: t("newPasswordTitle") };
}

export default async function NewPasswordPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("Auth");
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-3xl font-semibold">{t("newPasswordTitle")}</h1>
      <NewPasswordForm />
    </div>
  );
}
