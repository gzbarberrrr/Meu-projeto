import { getTranslations, setRequestLocale } from "next-intl/server";
import { ArrowLeft, ShoppingBasket } from "lucide-react";
import { Link, redirect } from "@/i18n/navigation";
import { Card } from "@/components/ui/card";
import { ShoppingList } from "@/components/eat/shopping-list";
import { HouseholdPicker } from "@/components/eat/household-picker";
import { addDays, weekStart } from "@/lib/dates";
import { formatIsoDay } from "@/lib/format";
import { getAppProfile, profileToday } from "@/server/app/profile";
import { getShoppingList } from "@/server/plans/pages";
import type { Locale } from "@/i18n/routing";

/** Lista de compras automática: refeições ainda por fazer, de hoje até domingo, por secção do supermercado. */
export default async function ShoppingPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const loc = locale as Locale;
  const profile = await getAppProfile();
  if (!profile) redirect({ href: "/entrar", locale });
  const t = await getTranslations("Shopping");
  const today = profileToday(profile);
  const start = weekStart(today);
  const end = addDays(start, 6);
  const { sections, meals } = await getShoppingList(profile!.id, today, end, loc, profile!.country === "BR" ? "BR" : "PT", profile!.household_size ?? 1);
  const title = t("shareTitle", { from: formatIsoDay(today, loc), to: formatIsoDay(end, loc) });

  return (
    <>
      <Link href="/comer" className="inline-flex min-h-touch items-center gap-2 font-semibold text-primary">
        <ArrowLeft className="size-5" aria-hidden /> {t("back")}
      </Link>
      <header className="flex flex-col gap-1">
        <h1 className="text-3xl font-semibold">{t("title")}</h1>
        <p className="text-muted">{t("intro", { count: meals, from: formatIsoDay(today, loc), to: formatIsoDay(end, loc) })}</p>
      </header>
      <HouseholdPicker initial={profile!.household_size ?? 1} />
      {sections.length ? (
        <ShoppingList sections={sections} week={start} title={title} />
      ) : (
        <Card className="flex flex-col items-center gap-4 py-10 text-center">
          <ShoppingBasket className="size-12 text-secondary-ink" aria-hidden />
          <p>{t("empty")}</p>
        </Card>
      )}
      <p className="text-muted">{t("offline")}</p>
    </>
  );
}
