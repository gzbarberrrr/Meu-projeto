import { getTranslations, setRequestLocale } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
import { AssistantChat } from "@/components/ai/assistant-chat";
import { getAppProfile } from "@/server/app/profile";
import { assistantBlock, assistantSuggestions } from "@/server/ai/assistant/page-data";

export default async function AskPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const profile = await getAppProfile();
  if (!profile) redirect({ href: "/entrar", locale });
  const t = await getTranslations("Assistant");
  const [suggestions, blocked] = await Promise.all([assistantSuggestions(profile!), assistantBlock()]);
  return (
    <>
      <header className="flex flex-col gap-1">
        <h1 className="text-3xl font-semibold">{t("title")}</h1>
        <p className="text-lg text-muted">{t("intro")}</p>
      </header>
      <AssistantChat conversationId={null} initialBubbles={[]} suggestions={suggestions} blocked={blocked} />
    </>
  );
}
