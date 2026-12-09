import { redirect } from "@/i18n/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { CheckinSync } from "@/components/checkin/checkin-sync";

/** Sem nome e data de nascimento (ex.: login social) não há plano: completar primeiro. */
export default async function CompleteProfileGate({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const { profile } = await getCurrentUser();
  if (!profile?.birth_date || !profile.name) redirect({ href: "/completar-perfil", locale });
  return (
    <>
      {children}
      <CheckinSync />
    </>
  );
}
