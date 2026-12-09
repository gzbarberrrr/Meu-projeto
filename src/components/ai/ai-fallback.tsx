import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import type { AssistantBlock } from "@/lib/ai/assistant-events";

/** Alternativa sem IA: a app continua útil quando o assistente não pode responder. */
export function AiFallback({ reason }: { reason: AssistantBlock }) {
  const t = useTranslations("Assistant");
  return (
    <section role="status" className="flex flex-col gap-4 rounded-xl border border-border bg-surface p-5">
      <p className="text-lg">{t(`blocked.${reason}`)}</p>
      {reason === "no_subscription" ? (
        <Button asChild className="w-fit">
          <Link href="/planos">{t("seePlans")}</Link>
        </Button>
      ) : null}
      {reason === "disabled" ? (
        <Button asChild variant="outline" className="w-fit">
          <Link href="/eu#me-privacy">{t("openPreferences")}</Link>
        </Button>
      ) : null}
      {reason === "signed_out" ? (
        <Button asChild className="w-fit">
          <Link href="/entrar">{t("back")}</Link>
        </Button>
      ) : null}
      <div className="flex flex-col gap-1">
        <p className="font-semibold">{t("meanwhile")}</p>
        <ul className="flex flex-col">
          {(
            [
              ["today", "/hoje"],
              ["recipes", "/comer"],
              ["workouts", "/mexer"],
              ["feel", "/sentir"],
            ] as const
          ).map(([key, href]) => (
            <li key={key}>
              <Link href={href} className="inline-flex min-h-touch items-center font-semibold text-primary underline underline-offset-4">
                {t(`links.${key}`)}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
