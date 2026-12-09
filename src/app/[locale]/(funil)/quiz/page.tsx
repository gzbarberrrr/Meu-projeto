import { getTranslations, setRequestLocale } from "next-intl/server";
import { QuizFlow } from "@/components/quiz/quiz-flow";

export async function generateMetadata() {
  const t = await getTranslations("Quiz");
  return { title: t("metaTitle"), robots: { index: false } };
}

export default async function QuizPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <QuizFlow />;
}
