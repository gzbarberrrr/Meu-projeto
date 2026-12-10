import { describe, expect, it, vi } from "vitest";
import { addDays } from "@/lib/dates";
import { findCorrelations, MIN_DAYS, type InsightDay } from "@/lib/insights/correlations";
import { reportInput, templateReport, weeklyStats } from "@/lib/insights/weekly";
import { buildDoctorReport, doctorSummary } from "@/lib/pdf/doctor-report";
import { findEnglishWords, findForbiddenPhrases } from "@/lib/content/language-rules";

const day = (date: string, over: Partial<InsightDay> = {}): InsightDay => ({
  date,
  sleep: 3,
  energy: 3,
  mood: "okay",
  symptoms: [],
  hotFlashes: 1,
  alcohol: false,
  caffeine: false,
  strength: false,
  moved: false,
  ...over,
});

/** 28 dias: álcool em dias alternados, com mais afrontamentos no dia seguinte. */
function alcoholPattern(n = 28): InsightDay[] {
  const out: InsightDay[] = [];
  for (let i = 0; i < n; i++) {
    const date = addDays("2026-11-10", i);
    const drankYesterday = i > 0 && (i - 1) % 2 === 0;
    out.push(day(date, { alcohol: i % 2 === 0, hotFlashes: drankYesterday ? 5 : 1 }));
  }
  return out;
}

describe("ligações descobertas (sem IA)", () => {
  it("precisa de pelo menos 14 dias de registos", () => {
    expect(findCorrelations(alcoholPattern(MIN_DAYS - 1))).toEqual([]);
    expect(findCorrelations(alcoholPattern(MIN_DAYS)).length).toBeGreaterThan(0);
  });

  it("encontra a ligação entre álcool e afrontamentos no dia seguinte", () => {
    const [top] = findCorrelations(alcoholPattern());
    expect(top).toMatchObject({ key: "alcohol_hot_flashes", withAvg: 5, withoutAvg: 1, direction: "higher" });
    expect(top.withDays).toBeGreaterThanOrEqual(4);
  });

  it("não mostra diferenças pequenas nem grupos pequenos", () => {
    const flat = Array.from({ length: 28 }, (_, i) => day(addDays("2026-11-10", i), { alcohol: i % 2 === 0, hotFlashes: 1 }));
    expect(findCorrelations(flat)).toEqual([]);
    const rare = Array.from({ length: 28 }, (_, i) => day(addDays("2026-11-10", i), { caffeine: i < 2, sleep: i < 3 ? 1 : 4 }));
    expect(findCorrelations(rare).some((c) => c.key === "caffeine_sleep")).toBe(false);
  });

  it("dias sem informação (null) não entram em nenhum grupo", () => {
    const unknown = alcoholPattern().map((d) => ({ ...d, alcohol: null }));
    expect(findCorrelations(unknown).some((c) => c.key.startsWith("alcohol"))).toBe(false);
  });
});

describe("relatório semanal", () => {
  const week = Array.from({ length: 7 }, (_, i) => day(addDays("2026-12-07", i), { sleep: 4, energy: 3, symptoms: i < 3 ? ["hot_flashes"] : ["headache"], hotFlashes: 2 }));
  const prev = Array.from({ length: 7 }, (_, i) => day(addDays("2026-11-30", i), { sleep: 2 }));
  const stats = weeklyStats({
    weekStart: "2026-12-07",
    week,
    previousWeek: prev,
    workouts: [
      { done: true, category: "strength" },
      { done: false, category: "strength" },
      { done: true, category: "walking_low_impact" },
    ],
    meals: [{ done: true }, { done: false }],
  });

  it("calcula os números em código", () => {
    expect(stats).toMatchObject({ daysLogged: 7, avgSleep: 4, prevAvgSleep: 2, hotFlashesTotal: 14, workoutsDone: 2, workoutsPlanned: 3, strengthDone: 1, mealsDone: 1 });
    expect(stats.topSymptoms[0]).toEqual({ symptom: "headache", days: 4 });
  });

  it("os dados enviados ao Claude não têm notas nem identificadores", () => {
    const input = reportInput(stats, [], { faixa_etaria: "50-54", fase: "menopause", objetivo: null });
    const raw = JSON.stringify(input);
    for (const k of ["nome", "name", "email", "birth_date", "nota", "note"]) expect(raw).not.toContain(`"${k}"`);
  });

  it("o texto modelo (sem IA) existe nas duas variantes, sem palavras proibidas", () => {
    const name = (s: string) => ({ hot_flashes: "Afrontamentos", headache: "Dor de cabeça" })[s] ?? s;
    const pt = templateReport(stats, "pt-PT", name);
    const br = templateReport(stats, "pt-BR", name);
    expect(pt.text).toContain("Registaste 7 dias");
    expect(br.text).toContain("Você registrou 7 dias");
    expect(pt.suggestion).toContain("força");
    for (const r of [pt, br]) {
      const all = `${r.title} ${r.text} ${r.suggestion}`;
      expect(findForbiddenPhrases(all)).toEqual([]);
      expect(findEnglishWords(all)).toEqual([]);
    }
    const empty = templateReport({ ...stats, daysLogged: 0 }, "pt-PT", name);
    expect(empty.text).toMatch(/Não faz mal/);
  });

  it("o texto modelo também existe em inglês, francês, italiano e espanhol", () => {
    const name = (s: string) => s;
    const expected = { en: "You logged 7 days", fr: "7 jours", it: "Hai registrato 7 giorni", es: "Has registrado 7 días" } as const;
    for (const [loc, start] of Object.entries(expected) as [keyof typeof expected, string][]) {
      const r = templateReport(stats, loc, name);
      expect(r.text, loc).toContain(start);
      expect(r.text, loc).not.toMatch(/Registaste|Fizeste/);
      expect(findForbiddenPhrases(`${r.title} ${r.text} ${r.suggestion}`, loc)).toEqual([]);
    }
    // Números no formato de cada país (vírgula decimal em francês, ponto em inglês).
    expect(templateReport({ ...stats, avgSleep: 3.5 }, "en", name).text).toContain("3.5");
    expect(templateReport({ ...stats, avgSleep: 3.5 }, "fr", name).text).toContain("3,5");
  });
});

describe("PDF para o médico", () => {
  const days = Array.from({ length: 90 }, (_, i) => ({
    ...day(addDays("2026-09-11", i), { symptoms: i % 3 === 0 ? ["hot_flashes", "night_sweats"] : [], hotFlashes: i % 3 === 0 ? 4 : 0, mood: i % 5 === 0 ? "low" : "good" }),
    period: i === 10 ? true : null,
  }));
  const data = {
    from: "2026-09-11",
    to: "2026-12-09",
    name: "Ana",
    age: 51,
    phase: "postmenopause",
    hrt: "no",
    days,
    weights: [
      { date: "2026-09-15", weight: 70 },
      { date: "2026-12-01", weight: 69.2 },
    ],
    correlations: [],
  };

  it("resume 3 meses de registos", () => {
    const s = doctorSummary(data);
    expect(s.totalDays).toBe(90);
    expect(s.loggedDays).toBe(90);
    expect(s.symptoms[0]).toEqual({ symptom: "hot_flashes", days: 30, percent: 33 });
    expect(s.periodDays).toBe(1);
    expect(s.weeks.length).toBeGreaterThanOrEqual(13);
  });

  it("gera um PDF válido com acentos portugueses", async () => {
    const t = vi.fn((key: string, v?: Record<string, string | number>) => `${key} ${v ? Object.values(v).join(" ") : ""} ção ã é`);
    const bytes = await buildDoctorReport(data, {
      t,
      phaseName: (p) => p,
      symptomName: (s) => s,
      correlationText: (c) => c.key,
      formatDate: (d) => d,
      formatNumber: (n) => String(n),
      today: "2026-12-09",
    });
    expect(Buffer.from(bytes.slice(0, 5)).toString()).toBe("%PDF-");
    expect(bytes.length).toBeGreaterThan(1500);
    expect(t).toHaveBeenCalledWith("symptomRow", expect.objectContaining({ symptom: "hot_flashes" }));
  });
});
