import { getTranslations, setRequestLocale } from "next-intl/server";
import { ResetPasswordForm } from "@/components/auth/other-forms";

export async function generateMetadata() {
  const t = await getTranslations("Auth");
  return { title: t("resetTitle") };
}

export default async function ResetPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("Auth");
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-3xl font-semibold">{t("resetTitle")}</h1>
        <p className="mt-2 text-muted">{t("resetSubtitle")}</p>
      </div>
      <ResetPasswordForm />
    </div>
  );
}
