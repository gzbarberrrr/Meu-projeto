import { setRequestLocale } from "next-intl/server";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";

/** A página inicial é mais larga do que as outras páginas públicas, para caberem as imagens da app. */
export default async function HomeLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return (
    <>
      <SiteHeader wide />
      <main id="conteudo" className="mx-auto max-w-5xl px-5 py-8">
        {children}
      </main>
      <SiteFooter />
    </>
  );
}
