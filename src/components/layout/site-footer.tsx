import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { LocaleSwitcher } from "./locale-switcher";
import { ThemeToggle } from "./theme-toggle";

/** Rodapé da parte pública. O aviso legal vive aqui, não em todos os ecrãs da app. */
export function SiteFooter({ showDisclaimer = true }: { showDisclaimer?: boolean }) {
  const t = useTranslations("Footer");
  return (
    <footer className="mt-16 border-t border-border bg-surface">
      <div className="mx-auto flex max-w-3xl flex-col gap-6 px-5 py-8">
        {showDisclaimer ? <p className="text-muted">{t("disclaimer")}</p> : null}
        <div className="flex flex-wrap items-center gap-4">
          <LocaleSwitcher />
          <ThemeToggle />
          <Link href="/instalar" className="inline-flex min-h-touch items-center font-semibold text-primary underline underline-offset-4">
            {t("install")}
          </Link>
        </div>
      </div>
    </footer>
  );
}
