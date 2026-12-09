import { setRequestLocale } from "next-intl/server";
import { Logo } from "@/components/brand/logo";
import { SiteFooter } from "@/components/layout/site-footer";

export default async function AuthLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return (
    <>
      <header className="mx-auto flex max-w-md px-5 pt-6">
        <Logo />
      </header>
      <main id="conteudo" className="mx-auto max-w-md px-5 py-8">
        {children}
      </main>
      {/* O aviso legal já aparece no formulário de registo. */}
      <SiteFooter showDisclaimer={false} />
    </>
  );
}
