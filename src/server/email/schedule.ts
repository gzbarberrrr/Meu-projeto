import type { FunnelTemplate } from "./templates";

/** Sequência de recuperação (dias depois de deixar o email). O dia 0 sai logo no quiz. */
export const RECOVERY_SEQUENCE: { day: number; template: FunnelTemplate }[] = [
  { day: 1, template: "recovery_recipe" },
  { day: 3, template: "recovery_myth" },
  { day: 5, template: "recovery_nutritionist" },
  { day: 7, template: "recovery_testimonial" },
  { day: 9, template: "recovery_offer" },
];

const DAY_MS = 24 * 60 * 60 * 1000;

/** Que email da sequência é devido agora (só no próprio dia, para não enviar vários de uma vez). */
export function dueRecoveryTemplate(emailCapturedAt: Date, now: Date): FunnelTemplate | null {
  const days = Math.floor((now.getTime() - emailCapturedAt.getTime()) / DAY_MS);
  return RECOVERY_SEQUENCE.find((s) => s.day === days)?.template ?? null;
}

/** O aviso do fim do período grátis sai entre 36 e 60 horas antes (≈ 2 dias). */
export function isTrialReminderDue(trialEnd: Date, now: Date) {
  const hoursLeft = (trialEnd.getTime() - now.getTime()) / 3_600_000;
  return hoursLeft > 36 && hoursLeft <= 60;
}
