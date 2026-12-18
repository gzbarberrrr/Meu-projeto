/**
 * Validação do conteúdo (receitas, exercícios, treinos) antes de entrar na base de dados.
 * A equipa prepara um ficheiro JSON; nada é publicado sem passar por aqui (secções 3, 10 e 17).
 */
import { z } from "zod";
import { findEnglishWords, findForbiddenPhrases } from "./language-rules";
import { SYMPTOMS } from "../quiz/definition";

const MEAL_TYPES = ["breakfast", "morning_snack", "lunch", "afternoon_snack", "dinner"] as const;
const SUITABLE = ["vegetarian", "lactose_free", "gluten_free", "fish_free"] as const;
const BENEFITS = ["high_protein", "bone_health", "light_dinner_for_sleep", "phytoestrogens", "fiber", "no_spicy"] as const;
const SECTIONS = ["produce", "meat_fish", "dairy", "bakery", "pantry", "frozen", "other"] as const;
const LIMITS = ["knees", "back", "shoulders", "pelvic_floor"] as const;
const CATEGORIES = ["strength", "walking_low_impact", "mobility", "pelvic_floor", "breathing"] as const;
const LEVELS = ["absolute_beginner", "beginner", "intermediate"] as const;
/** Unidades conhecidas (os rótulos por idioma estão nas mensagens "Shopping.unit"). */
export const UNITS = ["g", "ml", "un", "tbsp", "tsp"] as const;

const text = z.string().trim().min(1);
const localized = z.object({ "pt-PT": text, "pt-BR": text, en: text.optional(), fr: text.optional(), it: text.optional(), es: text.optional() });
const steps = z.array(text).min(1);
const localizedSteps = z.object({ "pt-PT": steps, "pt-BR": steps, en: steps.optional(), fr: steps.optional(), it: steps.optional(), es: steps.optional() });
const slug = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "slug inválido (minúsculas, números e hífens)");
const url = z.string().url().startsWith("https://", "o endereço tem de começar por https://");
/** Imagem: endereço https ou ficheiro da própria app (pasta public/conteudo). */
const image = z.union([url, z.string().regex(/^\/conteudo\/[a-z]+\/[a-z0-9-]+\.(svg|webp|jpg|png)$/, "imagem inválida")]);

const ingredient = z.object({
  position: z.number().int().min(1),
  name: localized,
  quantity: z.number().positive().nullable(),
  unit: z.enum(UNITS).nullable(),
  region: z.enum(["PT", "BR"]).nullable(),
  section: z.enum(SECTIONS),
});

export const recipeSchema = z.object({
  slug,
  title: localized,
  summary: localized.optional(),
  portions: localized,
  instructions: localizedSteps,
  meal_types: z.array(z.enum(MEAL_TYPES)).min(1),
  kcal: z.number().int().positive().max(1500),
  protein_g: z.number().min(0).max(150),
  carbs_g: z.number().min(0).max(250),
  fat_g: z.number().min(0).max(120),
  fiber_g: z.number().min(0).max(80),
  calcium_mg: z.number().int().min(0).max(3000).default(0),
  prep_minutes: z.number().int().positive().max(240),
  servings: z.number().int().positive().max(12).default(1),
  suitable_for: z.array(z.enum(SUITABLE)).default([]),
  benefits: z.array(z.enum(BENEFITS)).default([]),
  helps_symptoms: z.array(z.enum(SYMPTOMS)).default([]),
  regions: z.array(z.enum(["PT", "BR"])).min(1).default(["PT", "BR"]),
  image_url: image.nullable().default(null),
  reviewed_by: z.string().trim().min(1).nullable().default(null),
  ingredients: z.array(ingredient).min(1),
});

export const exerciseSchema = z.object({
  slug,
  name: localized,
  instructions: localized,
  easier_version: localized.nullable().default(null),
  harder_version: localized.nullable().default(null),
  video_url: url.nullable().default(null),
  image_url: image.nullable().default(null),
  unsuitable_for: z.array(z.enum(LIMITS)).default([]),
});

export const workoutSchema = z.object({
  slug,
  title: localized,
  description: localized,
  category: z.enum(CATEGORIES),
  level: z.enum(LEVELS),
  duration_minutes: z.union([z.literal(5), z.literal(10), z.literal(20), z.literal(30)]),
  low_energy_friendly: z.boolean().default(false),
  unsuitable_for: z.array(z.enum(LIMITS)).default([]),
  image_url: image.nullable().default(null),
  exercises: z
    .array(
      z
        .object({
          exercise: slug,
          sets: z.number().int().min(1).max(10).default(1),
          reps: z.number().int().min(1).max(100).nullable().default(null),
          seconds: z.number().int().min(1).max(1800).nullable().default(null),
          rest_seconds: z.number().int().min(0).max(300).default(0),
        })
        .refine((e) => e.reps != null || e.seconds != null, "cada exercício precisa de repetições ou de segundos"),
    )
    .min(1),
});

export const contentFileSchema = z.object({
  recipes: z.array(z.unknown()).default([]),
  exercises: z.array(z.unknown()).default([]),
  workouts: z.array(z.unknown()).default([]),
});

export type Recipe = z.infer<typeof recipeSchema>;
export type Exercise = z.infer<typeof exerciseSchema>;
export type Workout = z.infer<typeof workoutSchema>;

export interface ValidationResult {
  recipes: Recipe[];
  exercises: Exercise[];
  workouts: Workout[];
  errors: string[];
  warnings: string[];
}

/** Todas as frases de um objeto (para as listas de palavras proibidas e em inglês). */
function strings(value: unknown, path: string, out: { path: string; text: string }[] = []) {
  if (typeof value === "string") out.push({ path, text: value });
  else if (Array.isArray(value)) value.forEach((v, i) => strings(v, `${path}[${i}]`, out));
  else if (value && typeof value === "object")
    for (const [k, v] of Object.entries(value)) {
      // Endereços, identificadores e códigos não são texto visível.
      if (["slug", "image_url", "video_url", "exercise", "reviewed_by", "unit", "section", "region", "category", "level"].includes(k)) continue;
      if (["meal_types", "suitable_for", "benefits", "helps_symptoms", "regions", "unsuitable_for"].includes(k)) continue;
      strings(v, path ? `${path}.${k}` : k, out);
    }
  return out;
}

function checkLanguage(item: unknown, label: string, errors: string[]) {
  for (const { path, text: t } of strings(item, "")) {
    const forbidden = findForbiddenPhrases(t);
    if (forbidden.length) errors.push(`${label} · ${path}: expressões proibidas (${forbidden.join(", ")})`);
    const english = findEnglishWords(t);
    if (english.length) errors.push(`${label} · ${path}: palavras em inglês (${english.join(", ")})`);
  }
}

/** kcal declaradas vs. 4 kcal/g de proteína e hidratos e 9 kcal/g de gordura. */
export function macroDeviation(r: Pick<Recipe, "kcal" | "protein_g" | "carbs_g" | "fat_g">): number {
  const computed = 4 * r.protein_g + 4 * r.carbs_g + 9 * r.fat_g;
  return Math.abs(r.kcal - computed) / r.kcal;
}
export const MACRO_TOLERANCE = 0.15;

/**
 * @param publish se o conteúdo vai ficar visível às utilizadoras (exige imagem própria e revisão)
 * @param knownExercises exercícios que já existem na base de dados
 */
export function validateContent(raw: unknown, opts: { publish: boolean; knownExercises?: Map<string, { hasMedia: boolean }> }): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const file = contentFileSchema.safeParse(raw);
  if (!file.success) return { recipes: [], exercises: [], workouts: [], errors: ["O ficheiro tem de ter a forma { recipes: [], exercises: [], workouts: [] }"], warnings };

  const parseAll = <T>(items: unknown[], schema: z.ZodType<T>, kind: string): T[] =>
    items.flatMap((item, i) => {
      const label = `${kind} ${(item as { slug?: string })?.slug ?? `#${i + 1}`}`;
      // A linguagem é verificada sempre, mesmo que o resto do item tenha erros.
      checkLanguage(item, label, errors);
      const res = schema.safeParse(item);
      if (!res.success) {
        for (const issue of res.error.issues) errors.push(`${label} · ${issue.path.join(".") || "(raiz)"}: ${issue.message}`);
        return [];
      }
      return [res.data];
    });

  const recipes = parseAll(file.data.recipes, recipeSchema, "receita");
  const exercises = parseAll(file.data.exercises, exerciseSchema, "exercício");
  const workouts = parseAll(file.data.workouts, workoutSchema, "treino");

  const dupes = (list: { slug: string }[], kind: string) => {
    const seen = new Set<string>();
    for (const { slug: s } of list) {
      if (seen.has(s)) errors.push(`${kind} ${s}: slug repetido no ficheiro`);
      seen.add(s);
    }
  };
  dupes(recipes, "receita");
  dupes(exercises, "exercício");
  dupes(workouts, "treino");

  for (const r of recipes) {
    const label = `receita ${r.slug}`;
    const dev = macroDeviation(r);
    if (dev > MACRO_TOLERANCE)
      errors.push(`${label}: as kcal (${r.kcal}) não batem certo com os macros (${Math.round(4 * r.protein_g + 4 * r.carbs_g + 9 * r.fat_g)} kcal calculadas)`);
    if (r.fiber_g > r.carbs_g) errors.push(`${label}: a fibra não pode ser maior do que os hidratos`);
    // Cada posição: ou uma versão comum, ou uma versão por cada região da receita.
    const positions = new Map<number, (string | null)[]>();
    for (const i of r.ingredients) positions.set(i.position, [...(positions.get(i.position) ?? []), i.region]);
    for (const [pos, regions] of positions) {
      if (new Set(regions).size !== regions.length) errors.push(`${label}: ingrediente ${pos} repetido para a mesma região`);
      if (regions.includes(null) && regions.length > 1) errors.push(`${label}: ingrediente ${pos} tem versão comum e versão regional`);
      if (!regions.includes(null)) for (const reg of r.regions) if (!regions.includes(reg)) errors.push(`${label}: ingrediente ${pos} não tem versão para ${reg}`);
    }
    for (const i of r.ingredients) if (i.quantity != null && !i.unit) warnings.push(`${label}: ingrediente ${i.position} tem quantidade sem unidade`);
    if (r.benefits.includes("high_protein") && r.protein_g < 20) warnings.push(`${label}: etiqueta "rica em proteína" com menos de 20 g de proteína`);
    if (opts.publish) {
      if (!r.image_url) errors.push(`${label}: para publicar, precisa de imagem própria`);
      if (!r.reviewed_by) errors.push(`${label}: para publicar, precisa de revisão da nutricionista (reviewed_by)`);
    }
  }

  const fileExercises = new Map(exercises.map((e) => [e.slug, { hasMedia: Boolean(e.video_url || e.image_url) }]));
  for (const e of exercises) if (opts.publish && !e.video_url && !e.image_url) errors.push(`exercício ${e.slug}: precisa de vídeo ou imagem própria`);
  for (const w of workouts) {
    const label = `treino ${w.slug}`;
    for (const step of w.exercises) {
      const ex = fileExercises.get(step.exercise) ?? opts.knownExercises?.get(step.exercise);
      if (!ex) errors.push(`${label}: o exercício ${step.exercise} não existe`);
      else if (opts.publish && !ex.hasMedia) errors.push(`${label}: o exercício ${step.exercise} não tem vídeo nem imagem`);
    }
    if (opts.publish && !w.image_url) errors.push(`${label}: para publicar, precisa de imagem própria`);
  }

  for (const item of [...recipes, ...exercises, ...workouts])
    if (item.slug.startsWith("exemplo-")) errors.push(`${item.slug}: o prefixo "exemplo-" está reservado aos dados de desenvolvimento`);

  return { recipes, exercises, workouts, errors, warnings };
}
