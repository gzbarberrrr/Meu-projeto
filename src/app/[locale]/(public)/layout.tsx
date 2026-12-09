import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Logo } from "@/components/brand/logo";
import { SiteFooter } from "@/components/layout/site-footer";

export default async function PublicLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("Home");
  return (
    <>
      <header className="mx-auto flex max-w-3xl items-center justify-between gap-4 px-5 pt-6">
        <Logo />
        <Link href="/entrar" className="inline-flex min-h-touch items-center px-2 font-semibold text-primary underline underline-offset-4">
          {t("signIn")}
        </Link>
      </header>
      <main id="conteudo" className="mx-auto max-w-3xl px-5 py-10">
        {children}
      </main>
      <SiteFooter />
    </>
  );
}
