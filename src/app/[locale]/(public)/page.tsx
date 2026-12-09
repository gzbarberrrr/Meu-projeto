import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";

/** Fase 1: página inicial mínima. A landing page completa chega na fase 2. */
export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("Home");
  return (
    <section className="flex flex-col gap-6 py-8">
      <h1 className="text-4xl font-semibold text-primary">{t("title")}</h1>
      <p className="text-xl">{t("promise")}</p>
      <p className="text-muted">{t("comingSoon")}</p>
      <div className="flex flex-wrap gap-4">
        <Button asChild size="lg">
          <Link href="/registar">{t("cta")}</Link>
        </Button>
      </div>
      <p>
        {t("haveAccount")}{" "}
        <Link href="/entrar" className="inline-flex min-h-touch items-center font-semibold text-primary underline underline-offset-4">
          {t("signIn")}
        </Link>
      </p>
    </section>
  );
}
