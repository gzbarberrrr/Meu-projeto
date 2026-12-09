import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { buildShoppingList, ingredientsForRegion, roundForShopping, shoppingListText, type IngredientRow } from "@/lib/plans/shopping";
import { buildSteps, minutesToLog } from "@/lib/plans/player";
import { macroDeviation, validateContent } from "@/lib/content/validate";

const row = (recipeId: string, position: number, pt: string, quantity: number | null, unit: string | null, section: string, region: "PT" | "BR" | null = null, br = pt): IngredientRow => ({
  recipeId,
  position,
  name: { "pt-PT": pt, "pt-BR": br },
  quantity,
  unit,
  region,
  section,
});

describe("lista de compras", () => {
  const rows = [
    row("sopa", 1, "Lentilhas", 160, "g", "pantry", null, "Lentilha"),
    row("sopa", 2, "Cebola", 1, "un", "produce"),
    row("omelete", 1, "Ovos", 3, "un", "dairy"),
    row("omelete", 2, "Cebola", 0.5, "un", "produce"),
    row("omelete", 3, "Queijo fresco", 50, "g", "dairy", "PT"),
    row("omelete", 3, "Queijo minas frescal", 50, "g", "dairy", "BR", "Queijo minas frescal"),
    row("omelete", 4, "Sal", null, null, "pantry"),
  ];

  it("usa a versão da região dela e nunca a da outra região", () => {
    const pt = ingredientsForRegion(rows, "PT").map((r) => r.name["pt-PT"]);
    const br = ingredientsForRegion(rows, "BR").map((r) => r.name["pt-BR"]);
    expect(pt).toContain("Queijo fresco");
    expect(pt).not.toContain("Queijo minas frescal");
    expect(br).toContain("Queijo minas frescal");
    expect(br).not.toContain("Queijo fresco");
  });

  it("soma por semana, divide pelas doses da receita e agrupa por secção pela ordem do supermercado", () => {
    // Sopa para 2 doses planeada 3 vezes; omelete para 1 dose planeada 2 vezes.
    const list = buildShoppingList(rows, new Map([["sopa", 3], ["omelete", 2]]), new Map([["sopa", 2], ["omelete", 1]]), "PT", "pt-PT");
    expect(list.map((s) => s.section)).toEqual(["produce", "dairy", "pantry"]);
    const find = (name: string) => list.flatMap((s) => s.items).find((i) => i.name === name);
    expect(find("Lentilhas")?.quantity).toBe(240); // 160 g / 2 doses × 3
    expect(find("Cebola")?.quantity).toBe(2.5); // 0,5 × 3 + 0,5 × 2
    expect(find("Ovos")?.quantity).toBe(6);
    expect(find("Queijo fresco")?.quantity).toBe(100);
    expect(find("Sal")?.quantity).toBeNull(); // "q.b."
  });

  it("receitas que já não estão no plano não entram na lista", () => {
    const list = buildShoppingList(rows, new Map([["sopa", 1]]), new Map([["sopa", 2]]), "PT", "pt-PT");
    expect(list.flatMap((s) => s.items).map((i) => i.name)).toEqual(["Cebola", "Lentilhas"]);
  });

  it("arredonda para quantidades que se compram", () => {
    expect(roundForShopping(123, "g")).toBe(125);
    expect(roundForShopping(1, "g")).toBe(5);
    expect(roundForShopping(1.2, "un")).toBe(1.5);
  });

  it("o texto para partilhar não inclui o que já está no cesto", () => {
    const list = buildShoppingList(rows, new Map([["omelete", 1]]), new Map([["omelete", 1]]), "PT", "pt-PT");
    const ovos = list.flatMap((s) => s.items).find((i) => i.name === "Ovos")!;
    const text = shoppingListText("Lista", list, (s) => s, String, "q.b.", new Set([ovos.key]));
    expect(text).not.toContain("Ovos");
    expect(text).toContain("• Sal (q.b.)");
    expect(text).toContain("• Queijo fresco (50 g)");
  });
});

describe("leitor de treino", () => {
  it("monta séries e descansos, sem descanso depois da última série", () => {
    const steps = buildSteps([
      { sets: 2, reps: 10, seconds: null, restSeconds: 60 },
      { sets: 1, reps: null, seconds: 30, restSeconds: 30 },
    ]);
    expect(steps.map((s) => s.kind)).toEqual(["work", "rest", "work", "rest", "work"]);
    expect(steps[1]).toEqual({ kind: "rest", seconds: 60, next: 0 });
    expect(steps[3]).toEqual({ kind: "rest", seconds: 60, next: 1 });
    expect(steps[4]).toMatchObject({ kind: "work", exercise: 1, seconds: 30, reps: null });
  });

  it("regista o tempo real, com limites sensatos", () => {
    expect(minutesToLog(0, 12 * 60000, 20)).toBe(12);
    expect(minutesToLog(0, 10000, 20)).toBe(1);
    expect(minutesToLog(0, 5 * 60 * 60000, 20)).toBe(40);
  });
});

describe("importação de conteúdo", () => {
  const recipe = {
    slug: "sopa-de-lentilhas",
    title: { "pt-PT": "Sopa de lentilhas", "pt-BR": "Sopa de lentilha" },
    portions: { "pt-PT": "½ prato de legumes", "pt-BR": "½ prato de legumes" },
    instructions: { "pt-PT": ["Coze tudo."], "pt-BR": ["Cozinhe tudo."] },
    meal_types: ["dinner"],
    kcal: 320,
    protein_g: 17,
    carbs_g: 48,
    fat_g: 6,
    fiber_g: 14,
    prep_minutes: 30,
    image_url: "https://exemplo.pt/sopa.jpg",
    reviewed_by: "Nutricionista",
    ingredients: [{ position: 1, name: { "pt-PT": "Lentilhas", "pt-BR": "Lentilha" }, quantity: 80, unit: "g", region: null, section: "pantry" }],
  };

  it("aceita uma receita completa e revista", () => {
    const r = validateContent({ recipes: [recipe] }, { publish: true });
    expect(r.errors).toEqual([]);
    expect(r.recipes).toHaveLength(1);
  });

  it("recusa textos sem pt-BR, expressões proibidas e palavras em inglês", () => {
    const r = validateContent(
      { recipes: [{ ...recipe, slug: "a", title: { "pt-PT": "Sopa para secar a barriga" } }, { ...recipe, slug: "b", title: { "pt-PT": "Bowl", "pt-BR": "Bowl" } }] },
      { publish: false },
    );
    expect(r.errors.join("\n")).toMatch(/title\.pt-BR/);
    expect(r.errors.join("\n")).toMatch(/proibidas \(secar\)/);
    expect(r.errors.join("\n")).toMatch(/inglês \(bowl\)/);
  });

  it("recusa kcal que não batem certo com os macros", () => {
    expect(macroDeviation(recipe)).toBeLessThan(0.15);
    const r = validateContent({ recipes: [{ ...recipe, kcal: 900 }] }, { publish: false });
    expect(r.errors.join("\n")).toMatch(/não batem certo/);
  });

  it("para publicar exige imagem e revisão; como rascunho não", () => {
    const draft = { ...recipe, image_url: null, reviewed_by: null };
    expect(validateContent({ recipes: [draft] }, { publish: false }).errors).toEqual([]);
    const errors = validateContent({ recipes: [draft] }, { publish: true }).errors.join("\n");
    expect(errors).toMatch(/imagem própria/);
    expect(errors).toMatch(/revisão da nutricionista/);
  });

  it("ingredientes regionais precisam de versão para cada região da receita", () => {
    const r = validateContent(
      { recipes: [{ ...recipe, ingredients: [{ ...recipe.ingredients[0], region: "PT" }] }] },
      { publish: false },
    );
    expect(r.errors.join("\n")).toMatch(/não tem versão para BR/);
  });

  it("um treino só publica com exercícios que existem e têm vídeo ou imagem", () => {
    const workout = {
      slug: "forca-20",
      title: { "pt-PT": "Força", "pt-BR": "Força" },
      description: { "pt-PT": "Base.", "pt-BR": "Base." },
      category: "strength",
      level: "beginner",
      duration_minutes: 20,
      image_url: "https://exemplo.pt/t.jpg",
      exercises: [{ exercise: "cadeira", sets: 3, reps: 10 }],
    };
    expect(validateContent({ workouts: [workout] }, { publish: true }).errors.join("\n")).toMatch(/não existe/);
    const known = new Map([["cadeira", { hasMedia: false }]]);
    expect(validateContent({ workouts: [workout] }, { publish: true, knownExercises: known }).errors.join("\n")).toMatch(/não tem vídeo nem imagem/);
    known.set("cadeira", { hasMedia: true });
    expect(validateContent({ workouts: [workout] }, { publish: true, knownExercises: known }).errors).toEqual([]);
  });

  it("o prefixo dos exemplos de desenvolvimento não pode ser importado", () => {
    expect(validateContent({ recipes: [{ ...recipe, slug: "exemplo-sopa" }] }, { publish: false }).errors.join("\n")).toMatch(/reservado/);
  });
});

describe("o mesmo plano em todos os ecrãs (critério 17)", () => {
  const app = path.resolve(__dirname, "../../src/app");
  const files = (dir: string): string[] =>
    readdirSync(dir).flatMap((f) => {
      const p = path.join(dir, f);
      return statSync(p).isDirectory() ? files(p) : /\.(ts|tsx)$/.test(f) ? [p] : [];
    });

  it("nenhuma página lê os planos diretamente: Hoje, Comer e Mexer passam pela mesma função", () => {
    const direct = files(app).filter((f) => /from\("(meal_plans|workout_plans)"\)/.test(readFileSync(f, "utf8")));
    expect(direct).toEqual([]);
    const tabs = path.join(app, "[locale]/(app)/(perfil-completo)/(separadores)");
    for (const page of ["hoje/page.tsx", "comer/page.tsx", "mexer/page.tsx"]) {
      expect(readFileSync(path.join(tabs, page), "utf8")).toMatch(/from "@\/server\/app\/day"/);
    }
  });
});
