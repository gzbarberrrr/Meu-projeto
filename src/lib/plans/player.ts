/** Sequência de passos do leitor de treino: séries (por repetições ou por tempo) e descansos. */

export interface PlayerExercise {
  sets: number;
  reps: number | null;
  seconds: number | null;
  restSeconds: number;
}

export type PlayerStep =
  | { kind: "work"; exercise: number; set: number; sets: number; reps: number | null; seconds: number | null }
  | { kind: "rest"; seconds: number; next: number };

export function buildSteps(exercises: PlayerExercise[]): PlayerStep[] {
  const steps: PlayerStep[] = [];
  exercises.forEach((ex, i) => {
    const sets = Math.max(1, ex.sets);
    for (let s = 1; s <= sets; s++) {
      steps.push({ kind: "work", exercise: i, set: s, sets, reps: ex.seconds ? null : ex.reps, seconds: ex.seconds });
      const last = i === exercises.length - 1 && s === sets;
      if (!last && ex.restSeconds > 0) steps.push({ kind: "rest", seconds: ex.restSeconds, next: s < sets ? i : i + 1 });
    }
  });
  return steps;
}

/** Minutos de movimento a registar: o tempo real, entre 1 e o dobro da duração prevista. */
export function minutesToLog(startedAt: number, endedAt: number, plannedMinutes: number): number {
  const real = Math.round((endedAt - startedAt) / 60000);
  return Math.max(1, Math.min(real, plannedMinutes * 2));
}
