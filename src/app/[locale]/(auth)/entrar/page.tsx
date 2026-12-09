import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { SignInForm } from "@/components/auth/sign-in-form";
import { SocialButtons } from "@/components/auth/social-buttons";
import { safeNextPath, type AuthErrorKey } from "@/lib/auth/schemas";

const KNOWN_ERRORS: AuthErrorKey[] = ["notConfigured", "linkExpired", "generic", "rateLimited"];

export async function generateMetadata() {
  const t = await getTranslations("Auth");
  return { title: t("signIn") };
}

export default async function SignInPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ seguinte?: string; erro?: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { seguinte, erro } = await searchParams;
  const t = await getTranslations("Auth");
  const next = seguinte ? safeNextPath(seguinte) : undefined;
  const initialError = KNOWN_ERRORS.find((k) => k === erro);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-3xl font-semibold">{t("signInTitle")}</h1>
        <p className="mt-2 text-muted">{t("signInSubtitle")}</p>
      </div>
      <SocialButtons next={next} />
      <Divider />
      <SignInForm next={next} initialError={initialError} />
      <p>
        {t("noAccount")}{" "}
        <Link href="/registar" className="inline-flex min-h-touch items-center font-semibold text-primary underline underline-offset-4">
          {t("createAccount")}
        </Link>
      </p>
    </div>
  );
}

async function Divider() {
  const t = await getTranslations("Common");
  return (
    <div className="flex items-center gap-4 text-muted" aria-hidden>
      <span className="h-px flex-1 bg-border" />
      {t("or")}
      <span className="h-px flex-1 bg-border" />
    </div>
  );
}
