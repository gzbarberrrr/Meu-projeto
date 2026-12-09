/**
 * Importa receitas, exercícios e treinos de um ficheiro JSON, depois de os validar.
 *
 *   npm run content:import -- conteudo.json             valida e grava como rascunho (não publicado)
 *   npm run content:import -- conteudo.json --publish   valida as regras de publicação e publica
 *   npm run content:import -- conteudo.json --check     só valida, não toca na base de dados
 *
 * Precisa de NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY (no .env.local ou no ambiente).
 * Formato do ficheiro: ver scripts/content/README.md.
 */
import { readFileSync, existsSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import { validateContent } from "../../src/lib/content/validate";

function loadEnvFile(path: string) {
  if (!existsSync(path)) return;
  for (const line of readFileSync(path, "utf8").split("\n")) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}

async function main() {
  const args = process.argv.slice(2);
  const file = args.find((a) => !a.startsWith("--"));
  const publish = args.includes("--publish");
  const checkOnly = args.includes("--check");
  if (!file) {
    console.error("Indica o ficheiro: npm run content:import -- conteudo.json [--publish | --check]");
    process.exit(2);
  }
  const raw = JSON.parse(readFileSync(file, "utf8"));

  loadEnvFile(".env.local");
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const db = !checkOnly && url && key ? createClient(url, key, { auth: { persistSession: false } }) : null;
  if (!checkOnly && !db) {
    console.error("Faltam NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY. Usa --check para só validar.");
    process.exit(2);
  }

  // Exercícios que já existem na base de dados (um treino pode usá-los sem os repetir no ficheiro).
  const known = new Map<string, { hasMedia: boolean }>();
  if (db) {
    const { data, error } = await db.from("exercises").select("slug, video_url, image_url");
    if (error) throw error;
    for (const e of data ?? []) known.set(e.slug, { hasMedia: Boolean(e.video_url || e.image_url) });
  }

  const result = validateContent(raw, { publish, knownExercises: known });
  for (const w of result.warnings) console.warn(`aviso: ${w}`);
  if (result.errors.length) {
    for (const e of result.errors) console.error(`erro: ${e}`);
    console.error(`\n${result.errors.length} erro(s). Nada foi gravado.`);
    process.exit(1);
  }
  console.log(`Válido: ${result.recipes.length} receitas, ${result.exercises.length} exercícios, ${result.workouts.length} treinos.`);
  if (!db) return;

  const now = new Date().toISOString();
  for (const r of result.recipes) {
    const { ingredients, reviewed_by, ...row } = r;
    const { data, error } = await db
      .from("recipes")
      .upsert(
        { ...row, reviewed_by, reviewed_at: publish ? now : null, is_sample: false, published: publish },
        { onConflict: "slug" },
      )
      .select("id")
      .single();
    if (error) throw new Error(`receita ${r.slug}: ${error.message}`);
    await db.from("recipe_ingredients").delete().eq("recipe_id", data.id);
    const { error: ingError } = await db.from("recipe_ingredients").insert(
      ingredients.map((i) => ({ recipe_id: data.id, position: i.position, name: i.name, quantity: i.quantity, unit: i.unit, region: i.region, supermarket_section: i.section })),
    );
    if (ingError) throw new Error(`receita ${r.slug} (ingredientes): ${ingError.message}`);
  }

  for (const e of result.exercises) {
    const { error } = await db.from("exercises").upsert({ ...e, is_sample: false }, { onConflict: "slug" });
    if (error) throw new Error(`exercício ${e.slug}: ${error.message}`);
  }
  const { data: allEx } = await db.from("exercises").select("id, slug");
  const exId = new Map((allEx ?? []).map((e) => [e.slug, e.id]));

  for (const w of result.workouts) {
    const { exercises, ...row } = w;
    // Primeiro como rascunho: a base de dados só deixa publicar um treino com exercícios e imagens.
    const { data, error } = await db
      .from("workouts")
      .upsert({ ...row, is_sample: false, published: false, reviewed_at: publish ? now : null }, { onConflict: "slug" })
      .select("id")
      .single();
    if (error) throw new Error(`treino ${w.slug}: ${error.message}`);
    await db.from("workout_exercises").delete().eq("workout_id", data.id);
    const { error: exError } = await db.from("workout_exercises").insert(
      exercises.map((x, i) => ({ workout_id: data.id, position: i + 1, exercise_id: exId.get(x.exercise), sets: x.sets, reps: x.reps, seconds: x.seconds, rest_seconds: x.rest_seconds })),
    );
    if (exError) throw new Error(`treino ${w.slug} (exercícios): ${exError.message}`);
    if (publish) {
      const { error: pubError } = await db.from("workouts").update({ published: true }).eq("id", data.id);
      if (pubError) throw new Error(`treino ${w.slug} (publicar): ${pubError.message}`);
    }
  }
  console.log(publish ? "Importado e publicado." : "Importado como rascunho (não publicado).");
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
