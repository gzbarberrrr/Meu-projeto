import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Logo } from "@/components/brand/logo";
import { cn } from "@/lib/utils";
import { LocaleSwitcher } from "./locale-switcher";

/** Cabeçalho da parte pública: logótipo, idioma e entrada para quem já é cliente. */
export function SiteHeader({ wide = false }: { wide?: boolean }) {
  const t = useTranslations("Home");
  return (
    <header className={cn("mx-auto flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-5 pt-6", wide ? "max-w-5xl" : "max-w-3xl")}>
      <Logo />
      <div className="flex items-center gap-2">
        <LocaleSwitcher compact />
        <Link href="/entrar" className="inline-flex min-h-touch items-center px-2 font-semibold text-primary underline underline-offset-4">
          {t("signIn")}
        </Link>
      </div>
    </header>
  );
}
