import { getTranslations, setRequestLocale } from "next-intl/server";
import { Gift } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { normalizeReferralCode } from "@/lib/referrals/code";
import { canUseServerStorage } from "@/server/quiz/sessions";
import { referrerOf } from "@/server/referrals";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const t = await getTranslations("Referral");
  return { title: t("metaTitle"), robots: { index: false } };
}

/** Ligação de convite: explica a oferta. Não mostra nada sobre quem convidou. */
export default async function InvitePage({ params }: { params: Promise<{ locale: string; codigo: string }> }) {
  const { locale, codigo } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("Referral");
  const code = normalizeReferralCode(codigo);
  const valid = Boolean(code && canUseServerStorage() && (await referrerOf(code)));

  if (!valid) {
    return (
      <Card className="flex flex-col gap-4">
        <p>{t("pageInvalid")}</p>
        <Button asChild size="full">
          <Link href="/">{t("pageInvalidCta")}</Link>
        </Button>
      </Card>
    );
  }
  const steps = t.raw("pageSteps") as string[];
  return (
    <div className="flex flex-col gap-6">
      <h1 className="flex items-center gap-3 text-3xl font-semibold">
        <Gift className="size-8 text-primary" aria-hidden /> {t("pageTitle")}
      </h1>
      <p className="text-lg">{t("pageText")}</p>
      <ol className="flex list-decimal flex-col gap-2 pl-6">
        {steps.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ol>
      <Button asChild size="full">
        {/* Rota do servidor: guarda o convite e segue para o quiz. */}
        <a href={`/api/convite?c=${code}&locale=${locale}`}>{t("pageCta")}</a>
      </Button>
    </div>
  );
}
