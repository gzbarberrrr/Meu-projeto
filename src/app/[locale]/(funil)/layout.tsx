import { setRequestLocale } from "next-intl/server";
import { Logo } from "@/components/brand/logo";
import { SiteFooter } from "@/components/layout/site-footer";

/** Funil (quiz → resultado → planos → bem-vinda): sem distrações no cabeçalho. */
export default async function FunnelLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return (
    <>
      <header className="mx-auto flex max-w-xl px-5 pt-6">
        <Logo />
      </header>
      <main id="conteudo" className="mx-auto max-w-xl px-5 py-8">
        {children}
      </main>
      <SiteFooter />
    </>
  );
}
