import { getTranslations, setRequestLocale } from "next-intl/server";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { getCurrentUser } from "@/lib/auth/session";
import { signOut } from "@/app/[locale]/(auth)/actions";

/** Fase 1: página mínima com sessão. O ecrã Hoje completo chega na fase 3. */
export default async function TodayPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("Today");
  const ta = await getTranslations("Auth");
  const { profile } = await getCurrentUser();

  return (
    <>
      <header className="mx-auto flex max-w-3xl items-center justify-between gap-4 px-5 pt-6">
        <Logo />
        <form action={signOut}>
          <Button variant="ghost" type="submit">
            {ta("signOut")}
          </Button>
        </form>
      </header>
      <main id="conteudo" className="mx-auto flex max-w-3xl flex-col gap-6 px-5 py-8">
        <h1 className="text-3xl font-semibold">
          {profile?.name ? t("greeting", { name: profile.name }) : t("greetingNoName")}
        </h1>
        <Card>
          <p>{t("placeholder")}</p>
        </Card>
      </main>
    </>
  );
}
