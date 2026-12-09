import { setRequestLocale } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
import { getCurrentUser, hasActiveSubscription, isAdminUser } from "@/lib/auth/session";

// Depende sempre da sessão: nunca pré-gerar estas páginas.
export const dynamic = "force-dynamic";

/** Toda a área da app exige sessão (o proxy já redireciona; isto é a segunda barreira). */
export default async function AppLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { user } = await getCurrentUser();
  if (!user) redirect({ href: "/entrar", locale });
  // Sem subscrição ativa (ou período experimental), as funcionalidades pagas ficam bloqueadas.
  if (!isAdminUser(user) && !(await hasActiveSubscription())) redirect({ href: "/planos", locale });
  return <>{children}</>;
}
