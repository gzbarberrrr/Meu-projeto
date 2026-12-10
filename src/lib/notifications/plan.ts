/**
 * Plano diário de notificações (secção 14): no máximo 2 por dia, todas desligáveis.
 * Se ela ligar mais do que duas, ficam as mais importantes desse dia. Sem culpa, nunca.
 */
import { daysBetween, weekday } from "@/lib/dates";

export type NotificationKind = "weekly_report" | "checkin" | "workout" | "dinner" | "water" | "bedtime";
export const MAX_PER_DAY = 2;
/** Atraso máximo aceite (a tarefa corre a cada 15 minutos). Mais tarde do que isto já não serve. */
export const LATE_WINDOW_MINUTES = 45;

/** Por ordem de importância. */
export const NOTIFICATION_PRIORITY: NotificationKind[] = ["weekly_report", "checkin", "workout", "dinner", "water", "bedtime"];

export const DEFAULT_TIMES: Record<NotificationKind, string> = {
  checkin: "08:30",
  water: "11:00",
  workout: "18:00",
  dinner: "19:00",
  bedtime: "22:30",
  weekly_report: "20:00",
};

export interface ReminderSetting {
  on: boolean;
  time: string;
}
export type NotificationSettings = Partial<Record<NotificationKind, ReminderSetting>>;

export interface Slot {
  kind: NotificationKind;
  time: string;
}

export const toMinutes = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};

/** O relatório de domingo só fica pronto a partir das 19h (mais o tempo da tarefa): nunca antes das 19:30. */
export const EARLIEST_REPORT = "19:30";

export function slotTime(kind: NotificationKind, time: string | undefined): string {
  const t = time ?? DEFAULT_TIMES[kind];
  return kind === "weekly_report" && toMinutes(t) < toMinutes(EARLIEST_REPORT) ? EARLIEST_REPORT : t;
}

/** As (até) duas notificações deste dia, por ordem da hora. */
export function daySlots(settings: NotificationSettings, isoDate: string): Slot[] {
  const sunday = weekday(isoDate) === 0;
  return NOTIFICATION_PRIORITY.filter((k) => settings[k]?.on && (k !== "weekly_report" || sunday))
    .slice(0, MAX_PER_DAY)
    .map((kind) => ({ kind, time: slotTime(kind, settings[kind]?.time) }))
    .sort((a, b) => toMinutes(a.time) - toMinutes(b.time));
}

/** As que já deviam ter saído e ainda estão dentro da janela de atraso. */
export function dueSlots(slots: Slot[], nowMinutes: number, alreadySent: Set<string>): Slot[] {
  return slots.filter((s) => {
    const diff = nowMinutes - toMinutes(s.time);
    return diff >= 0 && diff < LATE_WINDOW_MINUTES && !alreadySent.has(s.kind);
  });
}

/** Há 4 dias ou mais sem treino de força (ou nunca fez nenhum mas já tem plano há 4 dias). */
export function strengthNudgeDue(lastStrength: string | null, since: string, today: string): boolean {
  const from = lastStrength ?? since;
  return daysBetween(from, today) >= 4;
}

export interface MessageContext {
  name: string | null;
  checkedInToday: boolean;
  dinner: string | null;
  workoutToday: { title: string; done: boolean } | null;
  strengthDue: boolean;
  waterMet: boolean;
  reportReady: boolean;
}

export type MessageKey =
  | "checkin"
  | "checkinNoName"
  | "dinner"
  | "strength"
  | "workout"
  | "water"
  | "bedtime"
  | "weeklyReport"
  | "weeklyReportNoName";

export interface PlannedMessage {
  key: MessageKey;
  values: Record<string, string>;
  path: string;
}

/** Decide o texto de cada notificação, ou nenhum (quando não faz sentido enviar). */
export function messageFor(kind: NotificationKind, ctx: MessageContext): PlannedMessage | null {
  const name = ctx.name?.trim() || null;
  switch (kind) {
    case "checkin":
      if (ctx.checkedInToday) return null;
      return { key: name ? "checkin" : "checkinNoName", values: name ? { name } : {}, path: "/hoje" };
    case "dinner":
      return ctx.dinner ? { key: "dinner", values: { recipe: ctx.dinner }, path: "/comer" } : null;
    case "workout":
      if (ctx.workoutToday?.done) return null;
      if (ctx.strengthDue) return { key: "strength", values: {}, path: "/mexer" };
      return ctx.workoutToday ? { key: "workout", values: { title: ctx.workoutToday.title }, path: "/mexer" } : null;
    case "water":
      return ctx.waterMet ? null : { key: "water", values: {}, path: "/hoje" };
    case "bedtime":
      return { key: "bedtime", values: {}, path: "/hoje" };
    case "weekly_report":
      if (!ctx.reportReady) return null;
      return { key: name ? "weeklyReport" : "weeklyReportNoName", values: name ? { name } : {}, path: "/sentir/relatorio" };
  }
}
