import type { Correlation, InsightDay } from "./correlations";

/**
 * Números do relatório semanal, calculados em código. O Claude só escreve o texto a partir destes
 * números (nunca os inventa); sem IA, a app usa o texto modelo.
 */
export interface WeeklyStats {
  weekStart: string;
  daysLogged: number;
  avgSleep: number | null;
  avgEnergy: number | null;
  prevAvgSleep: number | null;
  prevAvgEnergy: number | null;
  topSymptoms: { symptom: string; days: number }[];
  hotFlashesTotal: number | null;
  prevHotFlashesTotal: number | null;
  workoutsDone: number;
  workoutsPlanned: number;
  strengthDone: number;
  mealsDone: number;
  mealsPlanned: number;
  goodMoodDays: number;
}

const avg = (xs: number[]) => (xs.length ? Math.round((xs.reduce((a, b) => a + b, 0) / xs.length) * 10) / 10 : null);

export function weeklyStats(input: {
  weekStart: string;
  week: InsightDay[];
  previousWeek: InsightDay[];
  workouts: { done: boolean; category: string | null }[];
  meals: { done: boolean }[];
}): WeeklyStats {
  const logged = (ds: InsightDay[]) => ds.filter((d) => d.sleep != null || d.energy != null || d.mood != null || d.symptoms.length);
  const w = logged(input.week);
  const p = logged(input.previousWeek);
  const counts = new Map<string, number>();
  for (const d of w) for (const s of d.symptoms) counts.set(s, (counts.get(s) ?? 0) + 1);
  const hf = (ds: InsightDay[]) => {
    const known = ds.filter((d) => d.hotFlashes != null);
    return known.length ? known.reduce((a, d) => a + (d.hotFlashes ?? 0), 0) : null;
  };
  return {
    weekStart: input.weekStart,
    daysLogged: w.length,
    avgSleep: avg(w.flatMap((d) => (d.sleep != null ? [d.sleep] : []))),
    avgEnergy: avg(w.flatMap((d) => (d.energy != null ? [d.energy] : []))),
    prevAvgSleep: avg(p.flatMap((d) => (d.sleep != null ? [d.sleep] : []))),
    prevAvgEnergy: avg(p.flatMap((d) => (d.energy != null ? [d.energy] : []))),
    topSymptoms: [...counts.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 3)
      .map(([symptom, days]) => ({ symptom, days })),
    hotFlashesTotal: hf(w),
    prevHotFlashesTotal: hf(p),
    workoutsDone: input.workouts.filter((x) => x.done).length,
    workoutsPlanned: input.workouts.length,
    strengthDone: input.workouts.filter((x) => x.done && x.category === "strength").length,
    mealsDone: input.meals.filter((x) => x.done).length,
    mealsPlanned: input.meals.length,
    goodMoodDays: w.filter((d) => d.mood === "good" || d.mood === "great").length,
  };
}

/** Dados enviados ao Claude: só números e categorias, nunca nome, email ou notas escritas por ela. */
export function reportInput(stats: WeeklyStats, correlations: Correlation[], profile: { faixa_etaria: string | null; fase: string | null; objetivo: string | null }) {
  return {
    semana_que_comeca_em: stats.weekStart,
    perfil: profile,
    dias_com_registo: stats.daysLogged,
    sono_medio_1a5: stats.avgSleep,
    sono_medio_semana_anterior: stats.prevAvgSleep,
    energia_media_1a5: stats.avgEnergy,
    energia_media_semana_anterior: stats.prevAvgEnergy,
    sintomas_mais_frequentes: stats.topSymptoms.map((s) => ({ sintoma: s.symptom, dias: s.days })),
    afrontamentos_total: stats.hotFlashesTotal,
    afrontamentos_semana_anterior: stats.prevHotFlashesTotal,
    treinos_feitos: stats.workoutsDone,
    treinos_planeados: stats.workoutsPlanned,
    treinos_de_forca_feitos: stats.strengthDone,
    refeicoes_do_plano_feitas: stats.mealsDone,
    refeicoes_planeadas: stats.mealsPlanned,
    dias_com_bom_humor: stats.goodMoodDays,
    ligacoes_nos_registos: correlations.map((c) => ({ ligacao: c.key, media_com: c.withAvg, media_sem: c.withoutAvg, dias_com: c.withDays, dias_sem: c.withoutDays })),
  };
}

const fmt = (n: number, locale: string) => new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(n);

/** Texto modelo do relatório (sem IA). Também é o que fica se a IA falhar. */
export function templateReport(stats: WeeklyStats, locale: "pt-PT" | "pt-BR", symptomName: (s: string) => string): { title: string; text: string; suggestion: string } {
  const br = locale === "pt-BR";
  const parts: string[] = [];
  if (!stats.daysLogged) {
    return {
      title: br ? "A sua semana" : "A tua semana",
      text: br
        ? "Esta semana não houve registros diários. Não tem problema: quando registrar o sono, a energia e os sintomas, este relatório mostra como foi a sua semana."
        : "Esta semana não houve registos diários. Não faz mal: quando registares o sono, a energia e os sintomas, este relatório mostra como correu a tua semana.",
      suggestion: br ? "Tente registrar um minuto por dia, de manhã." : "Experimenta registar um minuto por dia, de manhã.",
    };
  }
  parts.push(br ? `Você registrou ${stats.daysLogged} ${stats.daysLogged === 1 ? "dia" : "dias"} esta semana.` : `Registaste ${stats.daysLogged} ${stats.daysLogged === 1 ? "dia" : "dias"} esta semana.`);
  if (stats.avgSleep != null) {
    const prev = stats.prevAvgSleep != null ? (br ? ` (na semana anterior, ${fmt(stats.prevAvgSleep, locale)})` : ` (na semana anterior, ${fmt(stats.prevAvgSleep, locale)})`) : "";
    parts.push(br ? `O seu sono ficou, em média, em ${fmt(stats.avgSleep, locale)} de 5${prev}.` : `O teu sono ficou, em média, em ${fmt(stats.avgSleep, locale)} em 5${prev}.`);
  }
  if (stats.avgEnergy != null) parts.push(br ? `A energia ficou em ${fmt(stats.avgEnergy, locale)} de 5.` : `A energia ficou em ${fmt(stats.avgEnergy, locale)} em 5.`);
  if (stats.topSymptoms.length) {
    const list = stats.topSymptoms.map((s) => `${symptomName(s.symptom).toLowerCase()} (${s.days} ${s.days === 1 ? "dia" : "dias"})`).join(", ");
    parts.push(br ? `Os sintomas mais frequentes foram: ${list}.` : `Os sintomas mais frequentes foram: ${list}.`);
  }
  if (stats.workoutsPlanned) {
    parts.push(br ? `Você fez ${stats.workoutsDone} de ${stats.workoutsPlanned} treinos do plano.` : `Fizeste ${stats.workoutsDone} de ${stats.workoutsPlanned} treinos do plano.`);
  }
  const suggestion =
    stats.strengthDone < 2
      ? br
        ? "Na próxima semana, tente fazer dois treinos de força curtos: ajudam os músculos, os ossos e o sono."
        : "Na próxima semana, experimenta fazer dois treinos de força curtos: ajudam os músculos, os ossos e o sono."
      : br
        ? "Continue assim: a regularidade conta mais do que a perfeição."
        : "Continua assim: a regularidade conta mais do que a perfeição.";
  return { title: br ? "A sua semana" : "A tua semana", text: parts.join(" "), suggestion };
}
