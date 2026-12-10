import { describe, expect, it } from "vitest";
import { addDays } from "@/lib/dates";
import { earnedAchievements, longestStreak, type AchievementData } from "@/lib/achievements/rules";
import { awardAchievements } from "@/server/achievements";
import { fakeDb } from "./helpers/fake-db";

const empty: AchievementData = { checkinDates: [], doneWorkouts: [], protein: [], doctorExport: false };
const days = (from: string, n: number, step = 1) => Array.from({ length: n }, (_, i) => addDays(from, i * step));

describe("regras das conquistas", () => {
  it("nada sem registos", () => {
    expect(earnedAchievements(empty)).toEqual([]);
  });

  it("sequências de dias seguidos", () => {
    expect(longestStreak(["2026-12-01", "2026-12-02", "2026-12-04", "2026-12-05", "2026-12-06"])).toBe(3);
    expect(longestStreak([])).toBe(0);
  });

  it("primeira semana completa: 7 dias de segunda a domingo (não 7 dias soltos)", () => {
    // 2026-12-07 é segunda-feira.
    expect(earnedAchievements({ ...empty, checkinDates: days("2026-12-07", 7) })).toContain("first_week");
    expect(earnedAchievements({ ...empty, checkinDates: days("2026-12-09", 7) })).not.toContain("first_week");
  });

  it("30 registos e quatro semanas seguidas", () => {
    const a = earnedAchievements({ ...empty, checkinDates: days("2026-11-02", 30, 1) });
    expect(a).toEqual(expect.arrayContaining(["checkins_30", "four_weeks"]));
    // Uma vez por semana durante 4 semanas: quatro semanas sim, 30 registos não.
    const b = earnedAchievements({ ...empty, checkinDates: days("2026-11-02", 4, 7) });
    expect(b).toContain("four_weeks");
    expect(b).not.toContain("checkins_30");
    // Com uma semana em falta, não.
    expect(earnedAchievements({ ...empty, checkinDates: ["2026-11-02", "2026-11-09", "2026-11-23", "2026-11-30"] })).not.toContain("four_weeks");
  });

  it("treinos: 10 de força, 7 de respiração e 7 dias seguidos a caminhar", () => {
    const w = (category: string, list: string[]) => list.map((day) => ({ day, category }));
    const a = earnedAchievements({
      ...empty,
      doneWorkouts: [...w("strength", days("2026-10-01", 10, 2)), ...w("breathing", days("2026-11-01", 7)), ...w("walking_low_impact", days("2026-12-01", 7))],
    });
    expect(a).toEqual(expect.arrayContaining(["strength_10", "breathing_7", "walk_week"]));
    const b = earnedAchievements({ ...empty, doneWorkouts: [...w("strength", days("2026-10-01", 9)), ...w("walking_low_impact", days("2026-12-01", 7, 2))] });
    expect(b).not.toContain("strength_10");
    expect(b).not.toContain("walk_week");
  });

  it("proteína atingida 5 dias seguidos (a meta de cada dia)", () => {
    const p = (date: string, eaten: number) => ({ date, eaten, target: 90 });
    expect(earnedAchievements({ ...empty, protein: days("2026-12-01", 5).map((d) => p(d, 92)) })).toContain("protein_5_days");
    const gap = days("2026-12-01", 5).map((d, i) => p(d, i === 2 ? 70 : 95));
    expect(earnedAchievements({ ...empty, protein: gap })).not.toContain("protein_5_days");
  });
});

describe("atribuição", () => {
  it("grava só as novas, com o cliente do servidor", async () => {
    const db = fakeDb((call) => {
      if (call.table === "user_achievements" && call.op === "select") return { data: [{ achievement_id: "first_week" }] };
      if (call.table === "checkins") return { data: days("2026-11-02", 30).map((date) => ({ date })) };
      return { data: [] };
    });
    const fresh = await awardAchievements("u1", "2026-12-09", ["first_doctor_export"], db as never);
    expect(fresh.sort()).toEqual(["checkins_30", "first_doctor_export", "four_weeks"]);
    const write = db.calls.find((c) => c.table === "user_achievements" && c.op === "upsert");
    expect(write?.payload).toEqual(expect.arrayContaining([{ user_id: "u1", achievement_id: "checkins_30" }]));
    expect((write?.payload as unknown[]).some((r) => (r as { achievement_id: string }).achievement_id === "first_week")).toBe(false);
  });

  it("um erro nunca estraga a ação de quem chama", async () => {
    const db = fakeDb(() => {
      throw new Error("sem rede");
    });
    await expect(awardAchievements("u1", "2026-12-09", [], db as never)).resolves.toEqual([]);
  });
});
