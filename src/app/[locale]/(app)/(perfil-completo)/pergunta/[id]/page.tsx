import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { AssistantChat } from "@/components/ai/assistant-chat";
import { getConversation } from "@/server/ai/assistant/conversations";
import { assistantBlock } from "@/server/ai/assistant/page-data";

export default async function ConversationPage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  const [conversation, blocked] = await Promise.all([getConversation(id), assistantBlock()]);
  if (!conversation) notFound();
  const t = await getTranslations("Assistant");
  return (
    <>
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-semibold">{t("title")}</h1>
        <Link href="/pergunta" className="inline-flex min-h-touch w-fit items-center font-semibold text-primary underline underline-offset-4">
          {t("newConversation")}
        </Link>
      </header>
      <AssistantChat conversationId={conversation.id} initialBubbles={conversation.bubbles} suggestions={[]} blocked={blocked} />
    </>
  );
}
