import { getTranslations, setRequestLocale } from "next-intl/server";
import { ArrowLeft } from "lucide-react";
import { Link, redirect } from "@/i18n/navigation";
import { MealLogger } from "@/components/eat/meal-logger";
import { aiAccess } from "@/server/ai/access";
import { getAppProfile, profileToday } from "@/server/app/profile";

/** Registar uma refeição fora do plano: por fotografia (estimativa que ela confirma) ou à mão. */
export default async function LogMealPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const profile = await getAppProfile();
  if (!profile) redirect({ href: "/entrar", locale });
  const t = await getTranslations("MealLog");
  const te = await getTranslations("Eat");
  const access = await aiAccess("meal_photo");
  return (
    <>
      <Link href="/comer" className="inline-flex min-h-touch w-fit items-center gap-2 font-semibold text-primary">
        <ArrowLeft className="size-5" aria-hidden /> {te("title")}
      </Link>
      <header className="flex flex-col gap-1">
        <h1 className="text-3xl font-semibold">{t("title")}</h1>
        <p className="text-lg text-muted">{t("intro")}</p>
      </header>
      <MealLogger today={profileToday(profile)} photoAvailable={access.ok} hideCalories={profile!.hide_calories} />
    </>
  );
}
