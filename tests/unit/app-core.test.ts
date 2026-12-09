import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { addDays, dayPart, daysUntilMonday, monthGrid, todayIn, weekStart } from "@/lib/dates";
import { askPeriodFor, checkinSchema } from "@/lib/checkin/schema";
import { detectRedFlags, unexplainedWeightLoss } from "@/lib/health/red-flags";
import { pickTodayCard } from "@/lib/day/card";
import { computeProgress, ratio, type PlannedMeal, type PlannedWorkout } from "@/lib/day/progress";
import { average, dayState, series, symptomDays, type FeelCheckin } from "@/lib/feel/stats";

describe("datas no fuso dela", () => {
  it("o dia muda à meia-noite de Lisboa e de São Paulo, não à de UTC", () => {
    const instant = new Date("2026-12-10T01:30:00Z");
    expect(todayIn("Europe/Lisbon", instant)).toBe("2026-12-10");
    expect(todayIn("America/Sao_Paulo", instant)).toBe("2026-12-09");
  });
  it("semanas começam à segunda e o calendário alinha", () => {
    expect(weekStart("2026-12-13")).toBe("2026-12-07");
    expect(daysUntilMonday("2026-12-13")).toBe(1);
    expect(daysUntilMonday("2026-12-14")).toBe(7);
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    const g = monthGrid("2026-12");
    expect(g.days).toHaveLength(31);
    expect(g.offset).toBe(1); // 1 de dezembro de 2026 é terça
    expect(dayPart(7)).toBe("morning");
    expect(dayPart(15)).toBe("afternoon");
    expect(dayPart(21)).toBe("evening");
    expect(dayPart(2)).toBe("evening");
  });
});

describe("registo diário", () => {
  const base = { date: "2026-12-09", sleep: 3, energy: 4, mood: "good" as const, symptoms: [] };
  it("aceita o mínimo (sono, energia, humor) e limpa a nota vazia", () => {
    const r = checkinSchema.parse({ ...base, note: "   " });
    expect(r.note).toBeNull();
    expect(r.hotFlashesCount).toBeNull();
  });
  it("só guarda a contagem de afrontamentos quando há afrontamentos", () => {
    expect(checkinSchema.parse({ ...base, hotFlashesCount: 4 }).hotFlashesCount).toBeNull();
    expect(checkinSchema.parse({ ...base, symptoms: ["hot_flashes"], hotFlashesCount: 4 }).hotFlashesCount).toBe(4);
  });
  it("recusa valores fora da escala e sintomas desconhecidos", () => {
    expect(checkinSchema.safeParse({ ...base, sleep: 6 }).success).toBe(false);
    expect(checkinSchema.safeParse({ ...base, symptoms: ["tosse"] }).success).toBe(false);
    expect(checkinSchema.safeParse({ ...base, date: "2026-13-01" }).success).toBe(false);
  });
  it("pergunta por sangramento depois da menopausa, e por menstruação antes", () => {
    expect(askPeriodFor("perimenopause")).toBe("period");
    expect(askPeriodFor("postmenopause")).toBe("bleeding");
    expect(askPeriodFor("surgical_or_treatment")).toBe(false);
  });
});

describe("bandeiras vermelhas (secção 11)", () => {
  it("sangramento depois da menopausa", () => {
    expect(detectRedFlags({ phase: "postmenopause", periodToday: true })).toEqual(["postmenopausal_bleeding"]);
    expect(detectRedFlags({ phase: "perimenopause", periodToday: true })).toEqual([]);
  });
  it("dor no peito e ideias de autoagressão na nota, com ou sem acentos", () => {
    expect(detectRedFlags({ note: "Hoje tive uma dor no peito ao subir as escadas" })).toEqual(["chest_pain"]);
    expect(detectRedFlags({ note: "às vezes penso em suicídio" })).toEqual(["self_harm"]);
    expect(detectRedFlags({ note: "nao quero viver assim" })).toEqual(["self_harm"]);
    expect(detectRedFlags({ note: "Dia cansativo, mas bom." })).toEqual([]);
  });
  it("tristeza persistente: a maioria dos últimos dias em baixo", () => {
    expect(detectRedFlags({ recentMoods: ["very_low", "low", "low", "very_low", "low"] })).toEqual(["persistent_low_mood"]);
    expect(detectRedFlags({ recentMoods: ["low", "good", "low", "great", "okay", "low"] })).toEqual([]);
    expect(detectRedFlags({ recentMoods: ["low", "low"] })).toEqual([]);
  });
  it("perda de peso não procurada (> 5% em 6 meses)", () => {
    const logs = [
      { date: "2026-07-01", weight_kg: 70 },
      { date: "2026-12-01", weight_kg: 65.5 },
    ];
    expect(unexplainedWeightLoss(logs, "more_energy")).toBe(true);
    expect(unexplainedWeightLoss(logs, "lose_weight")).toBe(false);
    expect(unexplainedWeightLoss([{ date: "2026-12-01", weight_kg: 65 }], "more_energy")).toBe(false);
  });
});

describe("ecrã Hoje", () => {
  it("cartão principal conforme a hora e o registo", () => {
    expect(pickTodayCard("morning", "2026-12-09", null)).toEqual({ kind: "checkin" });
    expect(pickTodayCard("afternoon", "2026-12-09", { symptoms: ["bloating", "hot_flashes"] })).toMatchObject({ kind: "tip", symptom: "hot_flashes" });
    expect(pickTodayCard("morning", "2026-12-09", { symptoms: [] })).toMatchObject({ kind: "tip", symptom: "general" });
    expect(pickTodayCard("evening", "2026-12-09", null)).toEqual({ kind: "evening", hasCheckin: false });
  });
  it("o progresso soma só o que foi marcado como feito", () => {
    const meal = (done: boolean, kcal: number, p: number): PlannedMeal => ({
      id: kcal,
      mealType: "lunch",
      done,
      recipe: { id: "r", slug: "r", title: "R", kcal, proteinG: p, imageUrl: null, prepMinutes: 10 },
    });
    const workout = (done: boolean, minutes: number, actual: number | null = null): PlannedWorkout => ({
      id: minutes,
      done,
      actualMinutes: actual,
      workout: { id: "w", slug: "w", title: "W", durationMinutes: minutes, imageUrl: null },
    });
    const p = computeProgress(
      [meal(true, 400, 30), meal(false, 600, 40)],
      [{ kcal: 200, proteinG: 10.4, confirmed: true }, { kcal: 900, proteinG: 50, confirmed: false }],
      [workout(true, 10, 12), workout(false, 20)],
      750,
    );
    expect(p).toEqual({ kcal: 600, proteinG: 40, waterMl: 750, movementMinutes: 12 });
    expect(ratio(150, 100)).toBe(1);
    expect(ratio(10, 0)).toBe(0);
  });
});

describe("separador Sentir", () => {
  const c = (date: string, sleep: number, energy: number, symptoms: string[] = [], flashes: number | null = null): FeelCheckin => ({
    date,
    sleep,
    energy,
    mood: "okay",
    symptoms,
    hot_flashes_count: flashes,
  });
  const data = [c("2026-12-01", 1, 1, ["hot_flashes"], 6), c("2026-12-02", 5, 5), c("2026-12-03", 3, 3, ["hot_flashes", "anxiety"])];
  it("cores do calendário: bem-estar e filtro por sintoma", () => {
    expect(dayState(data[0], "wellbeing")).toBe("low");
    expect(dayState(data[1], "wellbeing")).toBe("high");
    expect(dayState(data[2], "wellbeing")).toBe("mid");
    expect(dayState(undefined, "wellbeing")).toBe("none");
    expect(dayState(data[0], "hot_flashes")).toBe("symptomYes");
    expect(dayState(data[1], "hot_flashes")).toBe("symptomNo");
  });
  it("séries com dias sem registo e médias só dos dias com registo", () => {
    const s = series(data, "2026-12-04", 7, "sleep");
    expect(s.map((p) => p.value)).toEqual([null, null, null, 1, 5, 3, null]);
    expect(average(s)).toEqual({ avg: 3, days: 3 });
    expect(series(data, "2026-12-03", 3, "hotFlashes").map((p) => p.value)).toEqual([6, 0, 1]);
    expect(symptomDays(data, "2026-12-01", "2026-12-03")).toEqual([
      { symptom: "hot_flashes", days: 2 },
      { symptom: "anxiety", days: 1 },
    ]);
  });
});

describe("fonte única dos números (secção 6 e 15)", () => {
  const root = path.resolve(__dirname, "../../src");
  const files = (dir: string): string[] =>
    readdirSync(dir).flatMap((f) => {
      const p = path.join(dir, f);
      return statSync(p).isDirectory() ? files(p) : /\.(ts|tsx)$/.test(f) ? [p] : [];
    });
  it("só o módulo de metas escreve daily_targets e só um lê as metas para os ecrãs", () => {
    const writers: string[] = [];
    const readers: string[] = [];
    for (const f of files(root)) {
      const src = readFileSync(f, "utf8");
      if (!src.includes('"daily_targets"')) continue;
      const rel = path.relative(root, f);
      if (/from\("daily_targets"\)\s*\.(upsert|insert|update)/.test(src)) writers.push(rel);
      if (/from\("daily_targets"\)\s*\.select/.test(src)) readers.push(rel);
    }
    expect(writers).toEqual(["server/app/targets.ts"]);
    expect(readers).toEqual(["server/app/profile.ts"]);
  });
  it("o Hoje lê o plano do dia pela mesma função que o Comer vai usar", () => {
    const hoje = readFileSync(path.join(root, "app/[locale]/(app)/(perfil-completo)/(separadores)/hoje/page.tsx"), "utf8");
    expect(hoje).toContain("getDayPlan(");
    expect(hoje).not.toMatch(/from\("meal_plans"\)/);
  });
});
