/**
 * Regras do motor de planos (secção 10). Configuráveis para a nutricionista validar.
 * O motor é determinístico: os mesmos dados dão sempre o mesmo plano.
 */
export const planRules = {
  /** Tolerância da soma das calorias do dia em relação à meta. */
  kcalTolerance: 0.05,
  /** A proteína do dia tem de chegar a esta fração da meta. */
  proteinMinFraction: 0.95,
  /** A mesma receita no máximo N vezes por semana (limite absoluto, só usado quando faltam opções). */
  maxRepeatsPerWeek: 2,
  /**
   * Dias sem repetir a mesma receita, por refeição. O motor guarda o histórico das últimas semanas,
   * por isso a variedade continua de uma semana para a outra. Só repete se não houver alternativas.
   */
  noRepeatDays: { breakfast: 6, morning_snack: 3, lunch: 14, afternoon_snack: 3, dinner: 14 } as Record<string, number>,
  /** Abaixo deste número de opções novas, aceita receitas já usadas (as mais antigas primeiro). */
  minFreshCandidates: 3,
  /** Treinos: não repetir o mesmo treino de força ou mobilidade durante estes dias, se houver outro. */
  workoutNoRepeatDays: 10,
  /** Refeições principais (sempre) e lanches (0 a 2, para acertar a meta): 3 a 5 refeições por dia. */
  mainMeals: ["breakfast", "lunch", "dinner"] as const,
  snacks: ["morning_snack", "afternoon_snack"] as const,
  /** Quantos candidatos por refeição entram na procura (os mais bem pontuados). */
  candidatesPerMeal: 10,
  candidatesPerSnack: 8,
  /** Tempo máximo de preparação por resposta do quiz. */
  cookingMaxMinutes: { min_15: 15, min_30: 30, enjoys_cooking: 90 } as Record<string, number>,
  /** Etiquetas de benefício valorizadas por objetivo. */
  goalBenefits: {
    lose_weight: ["high_protein", "fiber"],
    more_energy: ["high_protein", "fiber"],
    sleep_better: ["light_dinner_for_sleep", "no_spicy"],
    strength_and_bones: ["high_protein", "bone_health"],
    manage_symptoms: ["phytoestrogens", "no_spicy", "light_dinner_for_sleep"],
  } as Record<string, string[]>,
  /** Ao jantar, para quem dorme mal ou tem afrontamentos/suores, valorizar "jantar leve" e "sem picante". */
  eveningSymptoms: ["insomnia", "night_sweats", "hot_flashes"],
  /** Treino (dias: 0 = segunda … 6 = domingo). */
  workouts: {
    strengthDays: { never: [0, 3], sometimes: [0, 3], regularly: [0, 2, 4] } as Record<string, number[]>,
    mobilityDays: [1, 5],
    pelvicFloorDays: [2, 6],
    breathingDays: [1, 3, 6],
    /** Caminhada todos os dias. */
    walkingEveryDay: true,
    levels: {
      never: ["absolute_beginner"],
      sometimes: ["absolute_beginner", "beginner"],
      regularly: ["beginner", "intermediate"],
    } as Record<string, string[]>,
    /** Sintomas que justificam sessões de respiração. */
    breathingSymptoms: ["anxiety", "hot_flashes", "insomnia", "irritability"],
  },
} as const;
