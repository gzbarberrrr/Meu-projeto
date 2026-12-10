import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { PDFDocument } from "pdf-lib";
import { collectUserData, USER_TABLES } from "@/server/account/export";
import { buildDataExportPdf, formatValue, MAX_ROWS_PER_SECTION, type DataExportText } from "@/lib/pdf/data-export";
import ptPT from "../../messages/pt-PT.json";
import ptBR from "../../messages/pt-BR.json";
import { fakeDb } from "./helpers/fake-db";
import { retentionCutoffs, RETENTION_DAYS } from "@/lib/retention";
import { runRetention } from "@/server/retention";

const USER = { id: "u-1", email: "ana@exemplo.pt", created_at: "2026-11-01T10:00:00Z" };
const MIGRATIONS = path.resolve(import.meta.dirname, "../../supabase/migrations");

/** Tabelas sem dados pessoais da utilizadora (catálogo, registos técnicos ou de faturação globais). */
const NOT_PERSONAL = new Set([
  "achievements",
  "exercises",
  "recipes",
  "recipe_ingredients",
  "workouts",
  "workout_exercises",
  "stripe_events",
  "ai_batches",
  "ai_budget_alerts",
]);

function tablesWithUserColumns() {
  const sql = readdirSync(MIGRATIONS)
    .sort()
    .map((f) => readFileSync(path.join(MIGRATIONS, f), "utf8"))
    .join("\n");
  const out = new Set<string>();
  for (const m of sql.matchAll(/create table public\.(\w+) \(([\s\S]*?)\n\);/g)) out.add(m[1]);
  return out;
}

describe("exportar os meus dados (RGPD)", () => {
  it("cobre todas as tabelas com dados pessoais", async () => {
    const db = fakeDb();
    const service = fakeDb();
    const data = await collectUserData(USER, db as never, service as never);
    const exported = new Set(Object.keys(data));
    for (const table of tablesWithUserColumns()) {
      if (NOT_PERSONAL.has(table)) continue;
      expect(exported.has(table), `a tabela ${table} não está na exportação`).toBe(true);
    }
  });

  it("filtra sempre pelo id da própria pessoa", async () => {
    const db = fakeDb(() => ({ data: [] }));
    const service = fakeDb(() => ({ data: [] }));
    await collectUserData(USER, db as never, service as never);
    for (const call of [...db.calls, ...service.calls]) {
      if (call.table === "ai_messages") {
        expect(call.filters.some(([op, col]) => op === "in" && col === "conversation_id")).toBe(true);
        continue;
      }
      expect(call.filters.some(([op, , v]) => op === "eq" && v === USER.id), call.table).toBe(true);
    }
    expect(db.calls.map((c) => c.table)).toEqual(expect.arrayContaining(USER_TABLES.map((t) => t.table)));
  });

  it("não exporta as chaves técnicas das notificações", async () => {
    const db = fakeDb((c) => (c.table === "push_subscriptions" ? { data: [{ endpoint: "https://push.exemplo/1", p256dh: "segredo", auth: "segredo", created_at: "x" }] } : { data: [] }));
    const data = await collectUserData(USER, db as never, fakeDb() as never);
    expect(data.push_subscriptions).toEqual([{ endpoint: "https://push.exemplo/1", created_at: "x" }]);
    expect(JSON.stringify(data)).not.toContain("segredo");
  });

  it("valores longos são cortados e objetos ficam em JSON", () => {
    expect(formatValue(null)).toBe("-");
    expect(formatValue({ a: 1 })).toBe('{"a":1}');
    expect(formatValue("x".repeat(1000)).length).toBeLessThan(700);
  });

  it("gera um PDF com uma secção por tabela e numeração de páginas", async () => {
    const rows = Array.from({ length: MAX_ROWS_PER_SECTION + 5 }, (_, i) => ({ date: `2026-11-${String((i % 28) + 1).padStart(2, "0")}`, sleep: 3, symptoms: ["hot_flashes"], notes: "Dormi mal 😴 – acordei às 4h" }));
    const titles: string[] = [];
    const tx: DataExportText = {
      title: "Os meus dados na NutriPhase",
      intro: "Introdução",
      exportedAt: "Exportado",
      fieldsNote: "Nota",
      account: "Conta",
      sectionTitle: (k) => {
        titles.push(k);
        return k;
      },
      count: (n) => `Registos: ${n}`,
      empty: "Sem registos.",
      truncated: (s, t) => `${s} de ${t}`,
      page: (p, t) => `Página ${p} de ${t}`,
    };
    const bytes = await buildDataExportPdf({ exported_at: "x", account: { id: USER.id, email: USER.email }, checkins: rows, weight_logs: [] }, tx);
    const doc = await PDFDocument.load(bytes);
    expect(doc.getPageCount()).toBeGreaterThan(3);
    expect(doc.getTitle()).toBe("Os meus dados na NutriPhase");
    expect(titles).toEqual(["checkins", "weight_logs"]);
  });

  it("todas as secções exportadas têm nome nas duas línguas", async () => {
    const data = await collectUserData(USER, fakeDb() as never, fakeDb() as never);
    for (const m of [ptPT, ptBR]) {
      const names = m.DataExport.section as Record<string, string>;
      for (const key of Object.keys(data)) {
        if (key === "account" || key === "exported_at") continue;
        expect(names[key], key).toBeTruthy();
      }
    }
  });
});

describe("prazos de conservação", () => {
  const now = new Date("2026-12-10T03:17:00Z");

  it("calcula as datas-limite a partir dos prazos", () => {
    const c = retentionCutoffs(now);
    expect(c.quizWithoutAccount).toBe("2026-09-11T03:17:00.000Z");
    expect(RETENTION_DAYS.aiUsageLinked).toBe(365);
    expect(c.aiUsageLinked.startsWith("2025-12-10")).toBe(true);
  });

  it("só apaga quizzes sem conta e desliga o uso da IA da pessoa sem apagar o custo", async () => {
    const db = fakeDb(() => ({}));
    const r = await runRetention(db as never, now);
    expect(Object.values(r).every((v) => v === "ok")).toBe(true);
    const quiz = db.calls.find((c) => c.table === "quiz_sessions")!;
    expect(quiz.op).toBe("delete");
    expect(quiz.filters).toContainEqual(["is", "user_id", null]);
    const email = db.calls.find((c) => c.table === "email_log")!;
    expect(email.filters).toContainEqual(["is", "user_id", null]);
    const usage = db.calls.find((c) => c.table === "ai_usage")!;
    expect(usage.op).toBe("update");
    expect(usage.payload).toEqual({ user_id: null });
    expect(db.calls.some((c) => c.op === "delete" && ["profiles", "checkins", "ai_usage"].includes(c.table))).toBe(false);
  });

  it("um erro numa tabela não impede as outras", async () => {
    const db = fakeDb((c) => (c.table === "quiz_sessions" ? { error: { message: "x" } } : {}));
    const r = await runRetention(db as never, now);
    expect(r.quiz_sessions).toBe("erro");
    expect(r.notification_log).toBe("ok");
  });
});

describe("política de privacidade", () => {
  for (const [locale, m] of [["pt-PT", ptPT], ["pt-BR", ptBR]] as const) {
    it(`${locale}: cita os cookies e os prazos que o código usa`, async () => {
      const { REFERRAL_COOKIE } = await import("@/lib/referrals/code");
      const { UTM_COOKIE } = await import("@/lib/analytics/events");
      const text = JSON.stringify(m.Legal.privacySections);
      expect(text).toContain(REFERRAL_COOKIE);
      expect(text).toContain(UTM_COOKIE);
      expect(text).toContain(`${RETENTION_DAYS.quizWithoutAccount} dias`);
      expect(text).toContain(`${RETENTION_DAYS.aiUsageLinked / 365 * 12} meses`);
      for (const provider of ["Supabase", "Vercel", "Stripe", "Resend", "Anthropic", "PostHog"]) expect(text).toContain(provider);
    });
  }
});
