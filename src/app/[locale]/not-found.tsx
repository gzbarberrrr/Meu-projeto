import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/brand/logo";

export default function NotFound() {
  const t = useTranslations("NotFound");
  return (
    <main id="conteudo" className="mx-auto flex max-w-md flex-col gap-6 px-5 py-12">
      <Logo />
      <h1 className="text-3xl font-semibold">{t("title")}</h1>
      <p>{t("text")}</p>
      <Button asChild size="full">
        <Link href="/">{t("home")}</Link>
      </Button>
    </main>
  );
}
