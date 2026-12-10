import { beforeEach, describe, expect, it, vi } from "vitest";
import { daySlots, dueSlots, messageFor, slotTime, strengthNudgeDue, type MessageContext } from "@/lib/notifications/plan";
import { minutesIn } from "@/lib/dates";
import { fakeDb, type DbCall } from "./helpers/fake-db";

const sendPush = vi.fn();
vi.mock("@/server/notifications/push", () => ({
  isPushConfigured: () => true,
  sendPush: (...a: unknown[]) => sendPush(...a),
}));
const sendUserEmail = vi.fn();
vi.mock("@/server/email/send", () => ({ sendUserEmail: (...a: unknown[]) => sendUserEmail(...a) }));

const { runNotifications } = await import("@/server/notifications/run");

const on = (time: string) => ({ on: true, time });
const WEDNESDAY = "2026-12-09";
const SUNDAY = "2026-12-13";

describe("plano diário de notificações", () => {
  it("nunca mais de 2 por dia, as mais importantes, por ordem da hora", () => {
    const all = { checkin: on("08:30"), water: on("11:00"), workout: on("18:00"), dinner: on("19:00"), bedtime: on("22:30"), weekly_report: on("20:00") };
    expect(daySlots(all, WEDNESDAY)).toEqual([
      { kind: "checkin", time: "08:30" },
      { kind: "workout", time: "18:00" },
    ]);
    // Ao domingo, o relatório passa à frente do treino.
    expect(daySlots(all, SUNDAY).map((s) => s.kind)).toEqual(["checkin", "weekly_report"]);
  });

  it("desligadas não contam, e o relatório nunca sai antes das 19:30", () => {
    expect(daySlots({ checkin: { on: false, time: "08:00" }, water: on("10:00") }, WEDNESDAY)).toEqual([{ kind: "water", time: "10:00" }]);
    expect(daySlots({}, WEDNESDAY)).toEqual([]);
    expect(slotTime("weekly_report", "09:00")).toBe("19:30");
    expect(slotTime("weekly_report", "21:00")).toBe("21:00");
  });

  it("só sai dentro da janela de atraso e nunca duas vezes", () => {
    const slots = [{ kind: "checkin" as const, time: "08:30" }];
    expect(dueSlots(slots, 8 * 60 + 29, new Set())).toEqual([]);
    expect(dueSlots(slots, 8 * 60 + 40, new Set())).toHaveLength(1);
    expect(dueSlots(slots, 9 * 60 + 20, new Set())).toEqual([]);
    expect(dueSlots(slots, 8 * 60 + 40, new Set(["checkin"]))).toEqual([]);
  });

  it("textos: com o nome, sem culpa, e nada quando não faz sentido", () => {
    const ctx: MessageContext = { name: "Ana", checkedInToday: false, dinner: "Sopa de legumes", workoutToday: { title: "Força 1", done: false }, strengthDue: false, waterMet: false, reportReady: true };
    expect(messageFor("checkin", ctx)).toMatchObject({ key: "checkin", values: { name: "Ana" } });
    expect(messageFor("checkin", { ...ctx, name: null })?.key).toBe("checkinNoName");
    expect(messageFor("checkin", { ...ctx, checkedInToday: true })).toBeNull();
    expect(messageFor("dinner", ctx)).toMatchObject({ values: { recipe: "Sopa de legumes" }, path: "/comer" });
    expect(messageFor("dinner", { ...ctx, dinner: null })).toBeNull();
    expect(messageFor("workout", ctx)?.key).toBe("workout");
    expect(messageFor("workout", { ...ctx, strengthDue: true })?.key).toBe("strength");
    expect(messageFor("workout", { ...ctx, workoutToday: { title: "x", done: true } })).toBeNull();
    expect(messageFor("water", { ...ctx, waterMet: true })).toBeNull();
    expect(messageFor("weekly_report", { ...ctx, reportReady: false })).toBeNull();
  });

  it("treino de força: lembrete ao fim de 4 dias", () => {
    expect(strengthNudgeDue("2026-12-06", "2026-11-01", WEDNESDAY)).toBe(false);
    expect(strengthNudgeDue("2026-12-05", "2026-11-01", WEDNESDAY)).toBe(true);
    expect(strengthNudgeDue(null, "2026-12-08", WEDNESDAY)).toBe(false);
  });

  it("minutos no fuso horário", () => {
    expect(minutesIn("Europe/Lisbon", new Date("2026-12-09T08:40:00Z"))).toBe(8 * 60 + 40);
    expect(minutesIn("America/Sao_Paulo", new Date("2026-12-09T12:00:00Z"))).toBe(9 * 60);
  });
});

describe("tarefa de envio", () => {
  const profile = (over: Record<string, unknown> = {}) => ({
    id: "u1",
    name: "Ana",
    locale: "pt-PT",
    timezone: "Europe/Lisbon",
    reminders: { checkin: on("08:30") },
    weekly_email: true,
    onboarding_completed_at: "2026-11-01T10:00:00Z",
    ...over,
  });

  function db(opts: { profiles?: unknown[]; sent?: unknown[]; devices?: unknown[]; checkin?: unknown; report?: unknown; active?: boolean } = {}) {
    return fakeDb((call: DbCall) => {
      if (call.table === "profiles") return { data: opts.profiles ?? [profile()] };
      if (call.table === "subscriptions") return { data: opts.active === false ? [] : [{ user_id: "u1", current_period_end: null }] };
      if (call.table === "notification_log" && call.op === "select") return { data: opts.sent ?? [] };
      if (call.table === "push_subscriptions" && call.op === "select")
        return { data: opts.devices ?? [{ user_id: "u1", endpoint: "https://push.exemplo/1", p256dh: "k".repeat(20), auth: "a".repeat(16) }] };
      if (call.table === "checkins") return { data: opts.checkin ?? null };
      if (call.table === "insights") return { data: opts.report ?? null };
      return undefined;
    });
  }

  beforeEach(() => {
    sendPush.mockReset().mockResolvedValue("sent");
    sendUserEmail.mockReset().mockResolvedValue(true);
  });

  it("envia o lembrete da manhã com o nome e regista-o", async () => {
    const fake = db();
    const r = await runNotifications(fake as never, new Date("2026-12-09T08:35:00Z"));
    expect(r.push).toBe(1);
    expect(sendPush).toHaveBeenCalledWith(expect.objectContaining({ endpoint: "https://push.exemplo/1" }), { title: "NutriPhase", body: "Bom dia, Ana. Como dormiste?", url: "/hoje" });
    const log = fake.calls.find((c) => c.table === "notification_log" && c.op === "insert");
    expect(log?.payload).toMatchObject({ user_id: "u1", local_date: WEDNESDAY, kind: "checkin", channel: "push" });
  });

  it("pt-BR: texto e ligação no idioma dela", async () => {
    await runNotifications(db({ profiles: [profile({ locale: "pt-BR", timezone: "America/Sao_Paulo" })] }) as never, new Date("2026-12-09T11:35:00Z"));
    expect(sendPush).toHaveBeenCalledWith(expect.anything(), { title: "NutriPhase", body: "Bom dia, Ana. Como você dormiu?", url: "/pt-BR/hoje" });
  });

  it("não repete, não envia fora de horas, sem subscrição ou se já fez o registo", async () => {
    await runNotifications(db({ sent: [{ user_id: "u1", local_date: WEDNESDAY, kind: "checkin" }] }) as never, new Date("2026-12-09T08:35:00Z"));
    await runNotifications(db() as never, new Date("2026-12-09T12:00:00Z"));
    await runNotifications(db({ active: false }) as never, new Date("2026-12-09T08:35:00Z"));
    const done = db({ checkin: { id: 1 } });
    const r = await runNotifications(done as never, new Date("2026-12-09T08:35:00Z"));
    expect(sendPush).not.toHaveBeenCalled();
    expect(r.skipped).toBe(1);
  });

  it("apaga aparelhos que já não aceitam notificações", async () => {
    sendPush.mockResolvedValue("gone");
    const fake = db();
    await runNotifications(fake as never, new Date("2026-12-09T08:35:00Z"));
    expect(fake.calls.some((c) => c.table === "push_subscriptions" && c.op === "delete")).toBe(true);
  });

  it("domingo: email do relatório com o texto da semana", async () => {
    const report = { id: 1, text: "Fizeste o registo em 5 dias.", data: { title: "A tua semana", suggestion: "Uma caminhada depois do jantar." } };
    const fake = db({ profiles: [profile({ reminders: {} })], devices: [], report });
    const r = await runNotifications(fake as never, new Date("2026-12-13T20:05:00Z"));
    expect(r.emails).toBe(1);
    expect(sendUserEmail).toHaveBeenCalledWith("u1", "u1@exemplo.pt", "pt-PT", "weekly_report", {
      name: "Ana",
      extraParagraphs: ["A tua semana", "Fizeste o registo em 5 dias.", "Uma caminhada depois do jantar."],
    });
  });

  it("sem email do relatório se ela o desligou", async () => {
    await runNotifications(db({ profiles: [profile({ reminders: {}, weekly_email: false })], report: { text: "x", data: {} } }) as never, new Date("2026-12-13T20:05:00Z"));
    expect(sendUserEmail).not.toHaveBeenCalled();
  });
});
