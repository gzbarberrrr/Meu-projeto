"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { ChevronLeft, ChevronRight, Pause, Play, Plus, X } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { track } from "@/lib/analytics/client";
import { buildSteps, minutesToLog } from "@/lib/plans/player";
import type { WorkoutDetail } from "@/server/plans/pages";
import { completeWorkout } from "@/server/plans/actions";

type WakeLock = { release: () => Promise<void> };

/** O ecrã não se apaga durante o treino (Screen Wake Lock), e volta a pedir quando ela regressa à app. */
function useWakeLock(active: boolean) {
  useEffect(() => {
    if (!active) return;
    const nav = navigator as Navigator & { wakeLock?: { request: (t: "screen") => Promise<WakeLock> } };
    if (!nav.wakeLock) return;
    let lock: WakeLock | null = null;
    let cancelled = false;
    const request = () =>
      nav.wakeLock!.request("screen").then(
        (l) => {
          if (cancelled) void l.release();
          else lock = l;
        },
        () => {},
      );
    const onVisible = () => {
      if (document.visibilityState === "visible") void request();
    };
    void request();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVisible);
      void lock?.release().catch(() => {});
    };
  }, [active]);
}

export function WorkoutPlayer({ workout }: { workout: WorkoutDetail }) {
  const t = useTranslations("Player");
  const steps = useMemo(() => buildSteps(workout.exercises), [workout.exercises]);
  const [index, setIndex] = useState(0);
  const [remaining, setRemaining] = useState<number | null>(null);
  const [reps, setReps] = useState(0);
  const [paused, setPaused] = useState(false);
  const [finished, setFinished] = useState<{ minutes: number; saved: boolean | null } | null>(null);
  const startedAt = useRef<number>(0);
  const step = steps[index];
  const total = workout.exercises.length;

  useWakeLock(!finished);

  useEffect(() => {
    startedAt.current = Date.now();
  }, []);

  const finish = useCallback(async () => {
    const minutes = minutesToLog(startedAt.current, Date.now(), workout.durationMinutes);
    setFinished({ minutes, saved: null });
    const res = await completeWorkout(workout.id, minutes).catch(() => ({ ok: false }));
    if (res.ok) track("workout_done", { category: workout.category, minutes });
    setFinished({ minutes, saved: res.ok });
  }, [workout.id, workout.category, workout.durationMinutes]);

  const go = useCallback(
    (to: number) => {
      if (to >= steps.length) {
        void finish();
        return;
      }
      const next = steps[Math.max(0, to)];
      setIndex(Math.max(0, to));
      setReps(0);
      setPaused(false);
      setRemaining(next.seconds);
    },
    [steps, finish],
  );

  // Primeiro passo.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- estado inicial depende dos passos calculados
    if (steps.length) setRemaining(steps[0].seconds);
  }, [steps]);

  // Contagem decrescente dos passos por tempo e dos descansos.
  useEffect(() => {
    if (finished || paused || remaining == null) return;
    const id =
      remaining <= 0
        ? window.setTimeout(() => {
            navigator.vibrate?.(200);
            go(index + 1);
          }, 0)
        : window.setTimeout(() => setRemaining((r) => (r == null ? r : r - 1)), 1000);
    return () => window.clearTimeout(id);
  }, [remaining, paused, finished, index, go]);

  if (!steps.length) return <p>{t("noExercises")}</p>;

  if (finished) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-6 text-center" aria-live="polite">
        <h1 className="text-4xl font-semibold">{t("finishedTitle")}</h1>
        <p className="text-xl">{t("finishedText", { minutes: finished.minutes })}</p>
        {finished.saved === false ? (
          <>
            <p className="text-error">{t("saveError")}</p>
            <Button size="lg" onClick={() => void finish()}>
              {t("retry")}
            </Button>
          </>
        ) : null}
        <Button asChild size="lg" variant={finished.saved === false ? "outline" : "primary"}>
          <Link href="/hoje">{t("backToday")}</Link>
        </Button>
      </div>
    );
  }

  const exercise = workout.exercises[step.kind === "work" ? step.exercise : step.next];
  const mm = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

  return (
    <div className="flex flex-1 flex-col gap-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-lg font-semibold">
          {step.kind === "work" ? t("exerciseOf", { n: step.exercise + 1, total }) : t("rest")}
        </p>
        <Button asChild variant="ghost" aria-label={t("exit")}>
          <Link href={`/mexer/treino/${workout.slug}`}>
            <X aria-hidden /> {t("exitShort")}
          </Link>
        </Button>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-border" role="progressbar" aria-valuemin={0} aria-valuemax={steps.length} aria-valuenow={index} aria-label={t("progress")}>
        <div className="h-full bg-primary transition-all" style={{ width: `${(index / steps.length) * 100}%` }} />
      </div>

      {exercise.videoUrl ? (
        <video
          key={exercise.videoUrl}
          src={exercise.videoUrl}
          poster={exercise.imageUrl ?? undefined}
          className="aspect-video w-full rounded-2xl bg-border object-cover"
          autoPlay
          muted
          loop
          playsInline
          aria-label={exercise.name}
        />
      ) : exercise.imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={exercise.imageUrl} alt={exercise.name} className="aspect-video w-full rounded-2xl object-cover" />
      ) : null}

      <div className="flex flex-col gap-2 text-center">
        <h1 className="text-3xl font-semibold">{step.kind === "rest" ? t("nextUp", { name: exercise.name }) : exercise.name}</h1>
        {step.kind === "work" ? <p className="text-lg">{t("setOf", { set: step.set, sets: step.sets })}</p> : null}
      </div>

      <div className="flex flex-col items-center gap-4" aria-live="polite">
        {remaining != null && (step.kind === "rest" || step.seconds) ? (
          <p className="text-8xl font-semibold tabular-nums" aria-label={t("secondsLeft", { seconds: remaining })}>
            {mm(remaining)}
          </p>
        ) : step.kind === "work" && step.reps ? (
          <>
            <p className="text-8xl font-semibold tabular-nums" aria-label={t("repsDone", { done: reps, total: step.reps })}>
              {reps}
              <span className="text-4xl text-muted">/{step.reps}</span>
            </p>
            <Button size="lg" variant="outline" className="min-h-20 w-full text-xl" onClick={() => setReps((r) => Math.min(r + 1, step.reps!))}>
              <Plus aria-hidden /> {t("addRep")}
            </Button>
          </>
        ) : null}
      </div>

      {step.kind === "work" ? (
        <details className="rounded-xl border border-border bg-surface p-4">
          <summary className="min-h-touch cursor-pointer content-center font-semibold">{t("howTo")}</summary>
          <p className="mt-2">{exercise.instructions}</p>
          {exercise.easier ? (
            <p className="mt-2">
              <strong>{t("easier")}:</strong> {exercise.easier}
            </p>
          ) : null}
          {exercise.harder ? (
            <p className="mt-2">
              <strong>{t("harder")}:</strong> {exercise.harder}
            </p>
          ) : null}
        </details>
      ) : null}

      <div className="mt-auto flex gap-3">
        <Button variant="outline" size="lg" onClick={() => go(index - 1)} disabled={index === 0} aria-label={t("previous")}>
          <ChevronLeft aria-hidden />
        </Button>
        {remaining != null && (step.kind === "rest" || step.seconds) ? (
          <Button variant="outline" size="lg" onClick={() => setPaused((p) => !p)} aria-label={paused ? t("resume") : t("pause")}>
            {paused ? <Play aria-hidden /> : <Pause aria-hidden />}
          </Button>
        ) : null}
        <Button size="lg" className="flex-1" onClick={() => go(index + 1)}>
          {index === steps.length - 1 ? t("finish") : step.kind === "rest" ? t("skipRest") : t("next")}
          {index === steps.length - 1 ? null : <ChevronRight aria-hidden />}
        </Button>
      </div>
    </div>
  );
}
