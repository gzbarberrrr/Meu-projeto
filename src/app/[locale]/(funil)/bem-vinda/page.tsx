import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { InstallGuide } from "@/components/pwa/install-guide";

export async function generateMetadata() {
  const t = await getTranslations("Welcome");
  return { title: t("metaTitle"), robots: { index: false } };
}

export default async function WelcomePage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ estado?: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { estado } = await searchParams;
  const status = estado === "ok" || estado === "login" ? estado : "pending";
  const t = await getTranslations("Welcome");

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-3">
        <h1 className="text-3xl font-semibold">{t("title")}</h1>
        <p className="text-xl">{t(status)}</p>
      </div>
      <Button asChild size="lg" className="w-full">
        {status === "ok" ? <Link href="/hoje">{t("start")}</Link> : <Link href="/entrar">{t("signIn")}</Link>}
      </Button>
      <section className="flex flex-col gap-4">
        <h2 className="text-2xl font-semibold">{t("installTitle")}</h2>
        <InstallGuide />
      </section>
    </div>
  );
}
