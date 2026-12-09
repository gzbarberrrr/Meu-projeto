import { getTranslations } from "next-intl/server";
import { Sparkles } from "lucide-react";
import { Card } from "@/components/ui/card";
import { quizResultText } from "@/server/ai/quiz-result";
import type { QuizSession } from "@/server/quiz/sessions";

/** Nota personalizada (com IA) no resultado do quiz. Carrega à parte: o resultado aparece logo. */
export async function QuizAiNote({ session }: { session: QuizSession }) {
  const text = await quizResultText(session);
  if (!text) return null;
  const t = await getTranslations("Result");
  return (
    <Card className="flex flex-col gap-3 border-2 border-primary/40">
      <h2 className="flex items-center gap-2 text-2xl font-semibold">
        <Sparkles className="size-6 text-primary" aria-hidden /> {t("aiNoteTitle")}
      </h2>
      {text.split(/\n{2,}/).map((p, i) => (
        <p key={i} className="whitespace-pre-line">
          {p}
        </p>
      ))}
      <p className="text-muted">{t("aiNoteHint")}</p>
    </Card>
  );
}
