import { getTranslations, setRequestLocale } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
import { Logo } from "@/components/brand/logo";
import { CompleteProfileForm } from "@/components/auth/other-forms";
import { getCurrentUser } from "@/lib/auth/session";

export default async function CompleteProfilePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { profile, user } = await getCurrentUser();
  if (profile?.birth_date && profile.name) redirect({ href: "/hoje", locale });
  const t = await getTranslations("Auth");
  const suggested = String(user?.user_metadata?.given_name ?? user?.user_metadata?.name ?? "");

  return (
    <>
      <header className="mx-auto flex max-w-md px-5 pt-6">
        <Logo />
      </header>
      <main id="conteudo" className="mx-auto flex max-w-md flex-col gap-6 px-5 py-8">
        <div>
          <h1 className="text-3xl font-semibold">{t("completeTitle")}</h1>
          <p className="mt-2 text-muted">{t("completeSubtitle")}</p>
        </div>
        <CompleteProfileForm defaultName={profile?.name ?? suggested.split(" ")[0]} />
      </main>
    </>
  );
}
