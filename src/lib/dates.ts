/** Datas no fuso horário da utilizadora (as datas guardadas são "dias" locais, AAAA-MM-DD). */

export function todayIn(timeZone: string, now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

export function hourIn(timeZone: string, now = new Date()): number {
  return Number(new Intl.DateTimeFormat("en-GB", { timeZone, hour: "2-digit", hourCycle: "h23" }).format(now));
}

export function addDays(isoDate: string, days: number): string {
  const d = new Date(`${isoDate}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T12:00:00Z`) - Date.parse(`${from}T12:00:00Z`)) / 86_400_000);
}

/** 0 = domingo … 6 = sábado. */
export function weekday(isoDate: string): number {
  return new Date(`${isoDate}T12:00:00Z`).getUTCDay();
}

/** Segunda-feira da semana desta data. */
export function weekStart(isoDate: string): string {
  return addDays(isoDate, -((weekday(isoDate) + 6) % 7));
}

/** Dias até à próxima segunda-feira (1 a 7). */
export function daysUntilMonday(isoDate: string): number {
  const wd = weekday(isoDate);
  return wd === 1 ? 7 : (8 - wd) % 7;
}

export type DayPart = "morning" | "afternoon" | "evening";

export function dayPart(hour: number): DayPart {
  if (hour >= 5 && hour < 12) return "morning";
  if (hour >= 12 && hour < 19) return "afternoon";
  return "evening";
}

/** Todos os dias de um mês (AAAA-MM), com o desvio da primeira semana (segunda = 0). */
export function monthGrid(month: string) {
  const first = `${month}-01`;
  const [y, m] = month.split("-").map(Number);
  const length = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const offset = (weekday(first) + 6) % 7;
  return { offset, days: Array.from({ length }, (_, i) => addDays(first, i)) };
}

export function isIsoDate(value: unknown): value is string {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(`${value}T12:00:00Z`));
}

/** Minutos desde a meia-noite no fuso horário dado (0 a 1439). */
export function minutesIn(timeZone: string, now = new Date()): number {
  const [h, m] = new Intl.DateTimeFormat("en-GB", { timeZone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(now).split(":").map(Number);
  return h * 60 + m;
}
