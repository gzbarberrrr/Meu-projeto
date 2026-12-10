import { intlLocale } from "@/i18n/locales";
import type { Locale } from "@/i18n/routing";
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

interface TemplateTexts {
  title: string;
  empty: string;
  emptySuggestion: string;
  logged: (n: number) => string;
  sleep: (avg: string, prev: string | null) => string;
  energy: (avg: string) => string;
  symptoms: (list: string) => string;
  daysOf: (n: number) => string;
  workouts: (done: number, planned: number) => string;
  strength: string;
  keepGoing: string;
}

const TEMPLATE: Record<Locale, TemplateTexts> = {
  "pt-PT": {
    title: "A tua semana",
    empty: "Esta semana não houve registos diários. Não faz mal: quando registares o sono, a energia e os sintomas, este relatório mostra como correu a tua semana.",
    emptySuggestion: "Experimenta registar um minuto por dia, de manhã.",
    logged: (n) => `Registaste ${n} ${n === 1 ? "dia" : "dias"} esta semana.`,
    sleep: (avg, prev) => `O teu sono ficou, em média, em ${avg} em 5${prev ? ` (na semana anterior, ${prev})` : ""}.`,
    energy: (avg) => `A energia ficou em ${avg} em 5.`,
    symptoms: (list) => `Os sintomas mais frequentes foram: ${list}.`,
    daysOf: (n) => `${n} ${n === 1 ? "dia" : "dias"}`,
    workouts: (done, planned) => `Fizeste ${done} de ${planned} treinos do plano.`,
    strength: "Na próxima semana, experimenta fazer dois treinos de força curtos: ajudam os músculos, os ossos e o sono.",
    keepGoing: "Continua assim: a regularidade conta mais do que a perfeição.",
  },
  "pt-BR": {
    title: "A sua semana",
    empty: "Esta semana não houve registros diários. Não tem problema: quando registrar o sono, a energia e os sintomas, este relatório mostra como foi a sua semana.",
    emptySuggestion: "Tente registrar um minuto por dia, de manhã.",
    logged: (n) => `Você registrou ${n} ${n === 1 ? "dia" : "dias"} esta semana.`,
    sleep: (avg, prev) => `O seu sono ficou, em média, em ${avg} de 5${prev ? ` (na semana anterior, ${prev})` : ""}.`,
    energy: (avg) => `A energia ficou em ${avg} de 5.`,
    symptoms: (list) => `Os sintomas mais frequentes foram: ${list}.`,
    daysOf: (n) => `${n} ${n === 1 ? "dia" : "dias"}`,
    workouts: (done, planned) => `Você fez ${done} de ${planned} treinos do plano.`,
    strength: "Na próxima semana, tente fazer dois treinos de força curtos: ajudam os músculos, os ossos e o sono.",
    keepGoing: "Continue assim: a regularidade conta mais do que a perfeição.",
  },
  en: {
    title: "Your week",
    empty: "There were no daily check-ins this week. That's fine: once you log your sleep, energy and symptoms, this report shows how your week went.",
    emptySuggestion: "Try logging for one minute a day, in the morning.",
    logged: (n) => `You logged ${n} ${n === 1 ? "day" : "days"} this week.`,
    sleep: (avg, prev) => `Your sleep averaged ${avg} out of 5${prev ? ` (the week before, ${prev})` : ""}.`,
    energy: (avg) => `Your energy was ${avg} out of 5.`,
    symptoms: (list) => `Your most frequent symptoms were: ${list}.`,
    daysOf: (n) => `${n} ${n === 1 ? "day" : "days"}`,
    workouts: (done, planned) => `You did ${done} of ${planned} planned workouts.`,
    strength: "Next week, try two short strength workouts: they help your muscles, bones and sleep.",
    keepGoing: "Keep going: consistency matters more than perfection.",
  },
  fr: {
    title: "Votre semaine",
    empty: "Aucun suivi quotidien cette semaine. Ce n'est pas grave : dès que vous noterez votre sommeil, votre énergie et vos symptômes, ce bilan montrera comment s'est passée votre semaine.",
    emptySuggestion: "Essayez de noter une minute par jour, le matin.",
    logged: (n) => `Vous avez fait votre suivi ${n} ${n === 1 ? "jour" : "jours"} cette semaine.`,
    sleep: (avg, prev) => `Votre sommeil a été en moyenne de ${avg} sur 5${prev ? ` (la semaine précédente, ${prev})` : ""}.`,
    energy: (avg) => `Votre énergie a été de ${avg} sur 5.`,
    symptoms: (list) => `Vos symptômes les plus fréquents : ${list}.`,
    daysOf: (n) => `${n} ${n === 1 ? "jour" : "jours"}`,
    workouts: (done, planned) => `Vous avez fait ${done} séances sur ${planned} prévues.`,
    strength: "La semaine prochaine, essayez deux courtes séances de renforcement : elles aident les muscles, les os et le sommeil.",
    keepGoing: "Continuez ainsi : la régularité compte plus que la perfection.",
  },
  it: {
    title: "La tua settimana",
    empty: "Questa settimana non ci sono state registrazioni giornaliere. Non fa niente: quando registrerai sonno, energia e sintomi, questo resoconto ti mostrerà com'è andata la settimana.",
    emptySuggestion: "Prova a registrare un minuto al giorno, al mattino.",
    logged: (n) => `Hai registrato ${n} ${n === 1 ? "giorno" : "giorni"} questa settimana.`,
    sleep: (avg, prev) => `Il tuo sonno è stato in media ${avg} su 5${prev ? ` (la settimana prima, ${prev})` : ""}.`,
    energy: (avg) => `L'energia è stata ${avg} su 5.`,
    symptoms: (list) => `I sintomi più frequenti sono stati: ${list}.`,
    daysOf: (n) => `${n} ${n === 1 ? "giorno" : "giorni"}`,
    workouts: (done, planned) => `Hai fatto ${done} allenamenti su ${planned} del piano.`,
    strength: "La prossima settimana prova due brevi allenamenti di forza: aiutano muscoli, ossa e sonno.",
    keepGoing: "Continua così: la costanza conta più della perfezione.",
  },
  es: {
    title: "Tu semana",
    empty: "Esta semana no hubo registros diarios. No pasa nada: cuando registres el sueño, la energía y los síntomas, este informe te mostrará cómo fue tu semana.",
    emptySuggestion: "Prueba a registrar un minuto al día, por la mañana.",
    logged: (n) => `Has registrado ${n} ${n === 1 ? "día" : "días"} esta semana.`,
    sleep: (avg, prev) => `Tu sueño fue, de media, ${avg} de 5${prev ? ` (la semana anterior, ${prev})` : ""}.`,
    energy: (avg) => `La energía fue ${avg} de 5.`,
    symptoms: (list) => `Los síntomas más frecuentes fueron: ${list}.`,
    daysOf: (n) => `${n} ${n === 1 ? "día" : "días"}`,
    workouts: (done, planned) => `Has hecho ${done} de ${planned} entrenamientos del plan.`,
    strength: "La próxima semana, prueba dos entrenamientos de fuerza cortos: ayudan a los músculos, los huesos y el sueño.",
    keepGoing: "Sigue así: la constancia cuenta más que la perfección.",
  },
};

/** Texto modelo do relatório (sem IA). Também é o que fica se a IA falhar. */
export function templateReport(stats: WeeklyStats, locale: Locale, symptomName: (s: string) => string): { title: string; text: string; suggestion: string } {
  const T = TEMPLATE[locale] ?? TEMPLATE["pt-PT"];
  const num = (n: number) => fmt(n, intlLocale(locale));
  if (!stats.daysLogged) return { title: T.title, text: T.empty, suggestion: T.emptySuggestion };
  const parts: string[] = [T.logged(stats.daysLogged)];
  if (stats.avgSleep != null) parts.push(T.sleep(num(stats.avgSleep), stats.prevAvgSleep != null ? num(stats.prevAvgSleep) : null));
  if (stats.avgEnergy != null) parts.push(T.energy(num(stats.avgEnergy)));
  if (stats.topSymptoms.length) {
    parts.push(T.symptoms(stats.topSymptoms.map((s) => `${symptomName(s.symptom).toLowerCase()} (${T.daysOf(s.days)})`).join(", ")));
  }
  if (stats.workoutsPlanned) parts.push(T.workouts(stats.workoutsDone, stats.workoutsPlanned));
  return { title: T.title, text: parts.join(" "), suggestion: stats.strengthDone < 2 ? T.strength : T.keepGoing };
}
