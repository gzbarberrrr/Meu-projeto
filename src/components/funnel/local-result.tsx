"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { loadJson, RESULT_KEY, type StoredResult } from "@/components/quiz/quiz-storage";
import { ResultView } from "./result-view";
import type { PreviewRecipe, PreviewWorkout } from "@/lib/quiz/preview";

/** Quando o servidor não tem a sessão (ex.: base de dados por ligar), usa as respostas do aparelho. */
export function LocalResult({ sessionId, recipes, workouts }: { sessionId: string; recipes: PreviewRecipe[]; workouts: PreviewWorkout[] }) {
  const t = useTranslations("Result");
  const [stored, setStored] = useState<StoredResult | null | undefined>(undefined);

  useEffect(() => {
    const s = loadJson<StoredResult>(RESULT_KEY);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setStored(s && s.id === sessionId ? s : null);
  }, [sessionId]);

  if (stored === undefined) return <p aria-busy>…</p>;
  if (!stored) {
    return (
      <div className="flex flex-col gap-5">
        <p>{t("notFound")}</p>
        <Button asChild size="full">
          <Link href="/quiz">{t("restart")}</Link>
        </Button>
      </div>
    );
  }
  return <ResultView sessionId={stored.id} name={stored.name} answers={stored.answers} recipes={recipes} workouts={workouts} />;
}
