import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { SignUpForm } from "@/components/auth/sign-up-form";
import { SocialButtons } from "@/components/auth/social-buttons";

export async function generateMetadata() {
  const t = await getTranslations("Auth");
  return { title: t("signUp") };
}

export default async function SignUpPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("Auth");
  const tc = await getTranslations("Common");
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-3xl font-semibold">{t("signUpTitle")}</h1>
        <p className="mt-2 text-muted">{t("signUpSubtitle")}</p>
      </div>
      <SignUpForm />
      <div className="flex items-center gap-4 text-muted" aria-hidden>
        <span className="h-px flex-1 bg-border" />
        {tc("or")}
        <span className="h-px flex-1 bg-border" />
      </div>
      <SocialButtons />
      <p>
        {t("haveAccount")}{" "}
        <Link href="/entrar" className="inline-flex min-h-touch items-center font-semibold text-primary underline underline-offset-4">
          {t("signIn")}
        </Link>
      </p>
    </div>
  );
}
