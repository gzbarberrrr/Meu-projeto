import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { Card } from "@/components/ui/card";
import { DashboardView } from "@/components/admin/dashboard-view";
import { createServiceClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import { getCurrentUser, isAdminUser } from "@/lib/auth/session";
import { loadDashboard, PERIODS, type Period } from "@/server/admin/dashboard";

export async function generateMetadata() {
  const t = await getTranslations("Admin");
  return { title: t("metaTitle"), robots: { index: false } };
}

/** Painel interno (secção 13): só para a conta de administração. Para as outras, a página não existe. */
export default async function AdminPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ dias?: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { user } = await getCurrentUser();
  if (!isAdminUser(user)) notFound();

  const { dias } = await searchParams;
  const days = (PERIODS.find((p) => String(p) === dias) ?? 30) as Period;
  if (!isSupabaseConfigured()) {
    const t = await getTranslations("Admin");
    return (
      <>
        <h1 className="text-3xl font-semibold">{t("title")}</h1>
        <Card>
          <p>{t("empty")}</p>
        </Card>
      </>
    );
  }
  return <DashboardView d={await loadDashboard(createServiceClient(), days)} locale={locale} />;
}
