import { describe, expect, it } from "vitest";
import { ageBandOf, answerStats, funnelSteps, retentionMatrix, sourceStats, trialConversion } from "@/lib/admin/stats";

describe("painel interno", () => {
  it("funil: percentagens em relação ao início e ao passo anterior", () => {
    const steps = funnelSteps({ started: 200, completed: 150, email: 100, checkout: 50, trial: 40, paid: 10 });
    expect(steps.map((s) => s.key)).toEqual(["started", "completed", "email", "checkout", "trial", "paid"]);
    expect(steps[1]).toMatchObject({ count: 150, ofStart: 75, ofPrevious: 75 });
    expect(steps[5]).toMatchObject({ ofStart: 5, ofPrevious: 25 });
    expect(funnelSteps({ started: 0, completed: 0, email: 0, checkout: 0, trial: 0, paid: 0 })[3].ofStart).toBe(0);
  });

  it("período grátis: só conta os que já terminaram", () => {
    expect(
      trialConversion([
        { status: "active", in_trial: false },
        { status: "past_due", in_trial: false },
        { status: "canceled", in_trial: false },
        { status: "trialing", in_trial: true },
      ]),
    ).toEqual({ ended: 3, paid: 2, rate: 66.7 });
  });

  it("respostas do quiz: contagens e percentagens, sem dados pessoais", () => {
    const s = answerStats([
      { age: 48, phase: "perimenopause", symptoms: ["hot_flashes", "insomnia"], mainSymptom: "hot_flashes", goal: "sleep_better" },
      { age: 53, phase: "menopause", symptoms: ["hot_flashes"], mainSymptom: "hot_flashes", restrictions: ["vegetarian"] },
      { age: 61, symptoms: [], goal: "sleep_better" },
      {},
    ]);
    expect(s.total).toBe(4);
    expect(s.symptoms[0]).toEqual({ key: "hot_flashes", count: 2, pct: 50 });
    expect(s.goal).toEqual([{ key: "sleep_better", count: 2, pct: 50 }]);
    expect(s.age.map((a) => a.key)).toEqual(["45-49", "50-54", "60+"]);
    expect(JSON.stringify(s)).not.toMatch(/email|name|nome/);
  });

  it("faixas etárias", () => {
    expect([39, 40, 44, 45, 50, 59, 60, undefined].map(ageBandOf)).toEqual(["18-39", "40-44", "40-44", "45-49", "50-54", "55-59", "60+", undefined]);
  });

  it("retenção: matriz por coorte, a mais recente primeiro, semanas futuras vazias", () => {
    const m = retentionMatrix(
      [
        { cohort: "2026-11-23", size: 10, week: 0, active: 10 },
        { cohort: "2026-11-23", size: 10, week: 1, active: 6 },
        { cohort: "2026-11-30", size: 4, week: 0, active: 3 },
      ],
      3,
    );
    expect(m).toEqual([
      { cohort: "2026-11-30", size: 4, weeks: [75, null, null] },
      { cohort: "2026-11-23", size: 10, weeks: [100, 60, null] },
    ]);
  });

  it("origem das visitas", () => {
    expect(
      sourceStats([
        { utm_source: "instagram", converted: true },
        { utm_source: "instagram", converted: false },
        { utm_source: null, converted: false },
      ]),
    ).toEqual([
      { source: "instagram", sessions: 2, converted: 1, rate: 50 },
      { source: "", sessions: 1, converted: 0, rate: 0 },
    ]);
  });
});
