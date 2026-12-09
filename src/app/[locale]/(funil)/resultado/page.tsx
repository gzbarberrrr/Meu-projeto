import { Suspense } from "react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { QuizAiNote } from "@/components/funnel/quiz-ai-note";
import { ResultView } from "@/components/funnel/result-view";
import { LocalResult } from "@/components/funnel/local-result";
import { TrackOnMount } from "@/components/analytics/track-on-mount";
import { getQuizSession, isUuid } from "@/server/quiz/sessions";
import { getPublishedPreviewContent } from "@/server/content/preview";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const t = await getTranslations("Result");
  return { title: t("metaTitle"), robots: { index: false } };
}

export default async function ResultPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ s?: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { s } = await searchParams;
  const id = isUuid(s) ? s : "";
  const [session, content] = await Promise.all([id ? getQuizSession(id) : null, getPublishedPreviewContent()]);

  return (
    <>
      <TrackOnMount event="result_view" />
      {session?.name ? (
        <ResultView
          sessionId={session.id}
          name={session.name}
          answers={session.answers}
          {...content}
          aiNote={
            <Suspense fallback={null}>
              <QuizAiNote session={session} />
            </Suspense>
          }
        />
      ) : (
        <LocalResult sessionId={id} {...content} />
      )}
    </>
  );
}
