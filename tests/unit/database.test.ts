/**
 * Corre as migrações reais e os dados iniciais num Postgres em memória (PGlite),
 * com uma simulação mínima do Supabase (papéis anon/authenticated, auth.uid(), storage),
 * e verifica as regras de RLS e as restrições que protegem a utilizadora.
 */
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { PGlite, type Transaction } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const root = path.resolve(__dirname, "../..");
const migrationsDir = path.join(root, "supabase/migrations");

const SUPABASE_STUB = `
  create role anon nologin;
  create role authenticated nologin;
  create role service_role nologin bypassrls;
  grant usage on schema public to anon, authenticated, service_role;
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
  alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;

  create schema auth;
  grant usage on schema auth to anon, authenticated, service_role;
  create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb, raw_app_meta_data jsonb);
  create function auth.jwt() returns jsonb language sql stable as $$
    select coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb, '{}'::jsonb)
  $$;
  create function auth.uid() returns uuid language sql stable as $$
    select nullif(auth.jwt() ->> 'sub', '')::uuid
  $$;

  create schema storage;
  grant usage on schema storage to anon, authenticated, service_role;
  create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
  create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text, owner uuid);
  alter table storage.objects enable row level security;
  grant all on storage.objects to anon, authenticated, service_role;
  create function storage.foldername(name text) returns text[] language sql immutable as $$
    select (string_to_array(name, '/'))[1:array_length(string_to_array(name, '/'), 1) - 1]
  $$;
`;

const ANA = "11111111-1111-1111-1111-111111111111";
const BIA = "22222222-2222-2222-2222-222222222222";

let db: PGlite;

function isoYearsAgo(years: number, extraDays = 0) {
  const d = new Date();
  d.setFullYear(d.getFullYear() - years);
  d.setDate(d.getDate() + extraDays);
  return d.toISOString().slice(0, 10);
}

async function createUser(id: string, meta: Record<string, unknown>) {
  await db.query("insert into auth.users (id, email, raw_user_meta_data) values ($1, $2, $3)", [
    id,
    `${id.slice(0, 4)}@exemplo.pt`,
    JSON.stringify(meta),
  ]);
}

/** Corre `fn` como uma utilizadora com sessão (ou anónima), numa transação que é desfeita no fim. */
async function as<T>(who: string | "anon", fn: (tx: Transaction) => Promise<T>, appRole?: string): Promise<T> {
  let result: T;
  await db
    .transaction(async (tx) => {
      const claims = who === "anon" ? { role: "anon" } : { sub: who, role: "authenticated", app_metadata: appRole ? { role: appRole } : {} };
      await tx.query("select set_config('request.jwt.claims', $1, true)", [JSON.stringify(claims)]);
      await tx.exec(`set local role ${who === "anon" ? "anon" : "authenticated"}`);
      result = await fn(tx);
      await tx.rollback();
    })
    .catch((e) => {
      if (!String(e).includes("rollback")) throw e;
    });
  return result!;
}

/** Espera que a consulta falhe, sem abortar o resto da transação (usa um savepoint). */
async function expectDenied(tx: Transaction, sql: string, params: unknown[], pattern: RegExp) {
  await tx.exec("savepoint s");
  await expect(tx.query(sql, params)).rejects.toThrow(pattern);
  await tx.exec("rollback to savepoint s");
}

beforeAll(async () => {
  db = new PGlite();
  await db.exec(SUPABASE_STUB);
  for (const file of readdirSync(migrationsDir).sort()) {
    await db.exec(readFileSync(path.join(migrationsDir, file), "utf8"));
  }
  await db.exec(readFileSync(path.join(root, "supabase/seed.sql"), "utf8"));

  await createUser(ANA, { name: "Ana", birth_date: isoYearsAgo(49), locale: "pt-PT", terms_version: "teste" });
  await createUser(BIA, { name: "Bia", birth_date: isoYearsAgo(55), locale: "pt-BR", terms_version: "teste" });
});

afterAll(async () => {
  await db?.close();
});

describe("esquema", () => {
  it("todas as tabelas do esquema public têm RLS ativa", async () => {
    const { rows } = await db.query<{ relname: string; relrowsecurity: boolean }>(`
      select c.relname, c.relrowsecurity from pg_class c
      join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public' and c.relkind = 'r'`);
    expect(rows.length).toBeGreaterThanOrEqual(22);
    expect(rows.filter((r) => !r.relrowsecurity).map((r) => r.relname)).toEqual([]);
  });

  it("os dados iniciais carregam: 8 conquistas e conteúdos só como exemplo, não publicados", async () => {
    const a = await db.query<{ n: number }>("select count(*)::int n from public.achievements");
    expect(a.rows[0].n).toBe(8);
    const r = await db.query<{ n: number }>("select count(*)::int n from public.recipes where not is_sample or published");
    expect(r.rows[0].n).toBe(0);
    const w = await db.query<{ n: number }>("select count(*)::int n from public.workouts where not is_sample or published");
    expect(w.rows[0].n).toBe(0);
  });

  it("nada é publicado sem imagem própria e revisão", async () => {
    await expect(db.query("update public.recipes set published = true where slug = 'exemplo-sopa-lentilhas'")).rejects.toThrow();
    await expect(db.query("update public.workouts set published = true where slug = 'exemplo-respirar-5'")).rejects.toThrow();
  });

  it("nunca há metas abaixo de 1.300 kcal", async () => {
    await expect(
      db.query(
        `insert into public.daily_targets (user_id, start_date, kcal, protein_g, carbs_g, fat_g, fiber_g, calcium_mg, water_ml, steps, rules_version)
         values ($1, current_date, 1200, 90, 100, 50, 25, 1200, 2000, 7000, 'teste')`,
        [ANA],
      ),
    ).rejects.toThrow();
  });
});

describe("contas e 18+", () => {
  it("ao criar a conta, nasce o perfil com o nome e fica registado o consentimento dos termos", async () => {
    const p = await db.query<{ name: string; locale: string; country: string }>(
      "select name, locale, country from public.profiles where id = $1",
      [BIA],
    );
    expect(p.rows[0]).toEqual({ name: "Bia", locale: "pt-BR", country: "BR" });
    const c = await db.query<{ kind: string }>("select kind from public.consents where user_id = $1", [ANA]);
    expect(c.rows.map((r) => r.kind)).toEqual(["terms"]);
  });

  it("menores de 18 anos não conseguem criar conta", async () => {
    const id = "33333333-3333-3333-3333-333333333333";
    await expect(createUser(id, { name: "Menor", birth_date: isoYearsAgo(18, 1) })).rejects.toThrow(/18/);
    const u = await db.query<{ n: number }>("select count(*)::int n from auth.users where id = $1", [id]);
    expect(u.rows[0].n).toBe(0);
  });

  it("faz 18 anos hoje: pode criar conta", async () => {
    const id = "44444444-4444-4444-4444-444444444444";
    await createUser(id, { name: "Hoje", birth_date: isoYearsAgo(18) });
    await db.query("delete from auth.users where id = $1", [id]);
  });

  it("não é possível mudar a data de nascimento para menor de idade", async () => {
    await as(ANA, async (tx) => {
      await expectDenied(tx, "update public.profiles set birth_date = $1 where id = $2", [isoYearsAgo(10), ANA], /18/);
    });
  });

  it("apagar a conta apaga os dados dela", async () => {
    const id = "55555555-5555-5555-5555-555555555555";
    await createUser(id, { name: "Temp", birth_date: isoYearsAgo(50) });
    await db.query("insert into public.checkins (user_id, date, sleep) values ($1, current_date, 3)", [id]);
    await db.query("delete from auth.users where id = $1", [id]);
    const left = await db.query<{ n: number }>(
      "select (select count(*) from public.profiles where id = $1) + (select count(*) from public.checkins where user_id = $1) as n",
      [id],
    );
    expect(Number(left.rows[0].n)).toBe(0);
  });
});

describe("RLS: cada utilizadora só vê os seus dados", () => {
  it("perfil: a Ana vê o seu e não vê o da Bia", async () => {
    const rows = await as(ANA, async (tx) => (await tx.query<{ id: string }>("select id from public.profiles")).rows);
    expect(rows.map((r) => r.id)).toEqual([ANA]);
  });

  it("registo diário: escreve o seu, não lê nem escreve o de outra", async () => {
    await db.query("insert into public.checkins (user_id, date, sleep, energy) values ($1, current_date, 2, 3)", [BIA]);
    await as(ANA, async (tx) => {
      await tx.query("insert into public.checkins (user_id, date, sleep, energy) values ($1, current_date, 4, 4)", [ANA]);
      const seen = await tx.query<{ user_id: string }>("select user_id from public.checkins");
      expect(seen.rows.map((r) => r.user_id)).toEqual([ANA]);
      await expectDenied(tx, "insert into public.checkins (user_id, date, sleep) values ($1, current_date - 1, 1)", [BIA], /row-level security/);
    });
    await as(ANA, async (tx) => {
      const upd = await tx.query("update public.checkins set note = 'x' where user_id = $1", [BIA]);
      expect(upd.affectedRows).toBe(0);
    });
  });

  it("metas e subscrições: só leitura (escritas pelo servidor)", async () => {
    await as(ANA, async (tx) => {
      await expectDenied(tx, `insert into public.daily_targets (user_id, start_date, kcal, protein_g, carbs_g, fat_g, fiber_g, calcium_mg, water_ml, steps, rules_version)
           values ($1, current_date, 1750, 95, 180, 60, 25, 1200, 2000, 7000, 'teste')`,
        [ANA],
        /row-level security/,
      );
      await expectDenied(tx, "insert into public.subscriptions (user_id, status) values ($1, 'active')", [ANA], /row-level security/);
      const sub = await tx.query<{ ok: boolean }>("select public.has_active_subscription() as ok");
      expect(sub.rows[0].ok).toBe(false);
    });
  });

  it("plano alimentar: pode marcar feito, não pode trocar a receita diretamente", async () => {
    const recipe = await db.query<{ id: string }>("select id from public.recipes limit 1");
    await db.query(
      "insert into public.meal_plans (user_id, week_start, day, meal_type, recipe_id) values ($1, current_date, current_date, 'lunch', $2)",
      [ANA, recipe.rows[0].id],
    );
    await as(ANA, async (tx) => {
      const done = await tx.query("update public.meal_plans set done = true, done_at = now() where user_id = $1", [ANA]);
      expect(done.affectedRows).toBe(1);
      await expectDenied(tx, "update public.meal_plans set recipe_id = recipe_id where user_id = $1", [ANA], /permission denied/);
    });
    await as(BIA, async (tx) => {
      const r = await tx.query("select * from public.meal_plans");
      expect(r.rows).toHaveLength(0);
    });
  });

  it("perfil: o identificador anónimo não é editável pelo browser", async () => {
    await as(ANA, async (tx) => {
      await expectDenied(tx, "update public.profiles set anon_id = gen_random_uuid() where id = $1", [ANA], /permission denied/);
      const ok = await tx.query("update public.profiles set goal = 'sleep_better' where id = $1", [ANA]);
      expect(ok.affectedRows).toBe(1);
    });
  });

  it("consentimentos: só acrescentar, nunca apagar o histórico", async () => {
    await as(ANA, async (tx) => {
      await tx.query("insert into public.consents (user_id, kind, version, granted) values ($1, 'health_data', 'v1', true)", [ANA]);
      const del = await tx.query("delete from public.consents where user_id = $1", [ANA]);
      expect(del.affectedRows).toBe(0);
      const current = await tx.query<{ kind: string }>("select kind from public.current_consents order by kind");
      expect(current.rows.map((r) => r.kind)).toEqual(["terms", "health_data"]);
    });
  });

  it("conversas com o assistente: a Bia não vê as da Ana", async () => {
    const conv = await db.query<{ id: string }>(
      "insert into public.ai_conversations (user_id, title) values ($1, 'teste') returning id",
      [ANA],
    );
    await db.query("insert into public.ai_messages (conversation_id, role, content) values ($1, 'user', '[]')", [conv.rows[0].id]);
    const seenByBia = await as(BIA, async (tx) => (await tx.query("select * from public.ai_messages")).rows.length);
    expect(seenByBia).toBe(0);
    await as(ANA, async (tx) => {
      expect((await tx.query("select * from public.ai_messages")).rows).toHaveLength(1);
      const fb = await tx.query("update public.ai_messages set feedback = 1");
      expect(fb.affectedRows).toBe(1);
      await expectDenied(tx, "update public.ai_messages set content = '[]'", [], /permission denied/);
    });
  });

  it("quiz anónimo e custos de IA: invisíveis para o browser", async () => {
    await db.query("insert into public.quiz_sessions (email) values ('ana@exemplo.pt')");
    await as("anon", async (tx) => {
      expect((await tx.query("select * from public.quiz_sessions")).rows).toHaveLength(0);
      await expectDenied(tx, "insert into public.quiz_sessions (email) values ('x@y.pt')", [], /row-level security/);
    });
    await as(ANA, async (tx) => {
      expect((await tx.query("select * from public.quiz_sessions")).rows).toHaveLength(0);
      expect((await tx.query("select * from public.ai_usage")).rows).toHaveLength(0);
    });
    const admin = await as(ANA, async (tx) => (await tx.query("select * from public.quiz_sessions")).rows.length, "admin");
    expect(admin).toBe(1);
  });

  it("funil: eventos do Stripe, registo de emails e procura por email são só do servidor", async () => {
    await db.query("insert into public.stripe_events (id, type) values ('evt_1', 'checkout.session.completed')");
    for (const who of ["anon", ANA] as const) {
      await as(who, async (tx) => {
        expect((await tx.query("select * from public.stripe_events")).rows).toHaveLength(0);
        expect((await tx.query("select * from public.email_log")).rows).toHaveLength(0);
        await expectDenied(tx, "insert into public.email_log (user_id, template, status) values ($1, 'welcome', 'sent')", [ANA], /row-level security|permission denied/);
        await expectDenied(tx, "select public.user_id_by_email('ana@exemplo.pt')", [], /permission denied/);
      });
    }
  });

  it("água e notificações: cada uma só vê e escreve as suas", async () => {
    await as(ANA, async (tx) => {
      await tx.query("insert into public.water_logs (user_id, date, ml) values ($1, current_date, 500)", [ANA]);
      await tx.query("insert into public.push_subscriptions (user_id, endpoint, p256dh, auth) values ($1, 'https://push.exemplo/ana', 'chave-publica-ana', 'segredo-ana')", [ANA]);
    });
    await as(BIA, async (tx) => {
      expect((await tx.query("select * from public.water_logs")).rows).toHaveLength(0);
      expect((await tx.query("select * from public.push_subscriptions")).rows).toHaveLength(0);
      await expectDenied(tx, "insert into public.water_logs (user_id, date, ml) values ($1, current_date, 250)", [ANA], /row-level security/);
    });
  });

  it("onboarding: só termina pela função, uma vez; lembretes e preferências são editáveis", async () => {
    await as(ANA, async (tx) => {
      await expectDenied(tx, "update public.profiles set onboarding_completed_at = now() where id = $1", [ANA], /permission denied/);
      const first = (await tx.query<{ complete_onboarding: string }>("select public.complete_onboarding()")).rows[0].complete_onboarding;
      expect(first).toBeTruthy();
      const second = (await tx.query<{ complete_onboarding: string }>("select public.complete_onboarding()")).rows[0].complete_onboarding;
      expect(String(second)).toBe(String(first));
      await tx.query(`update public.profiles set reminders = '{"checkin": {"on": true, "time": "08:30"}}', hide_weight = true where id = $1`, [ANA]);
      const me = (await tx.query<{ hide_weight: boolean; onboarding_completed_at: string | null }>("select hide_weight, onboarding_completed_at from public.profiles where id = $1", [ANA])).rows[0];
      expect(me.hide_weight).toBe(true);
      expect(me.onboarding_completed_at).toBeTruthy();
      // Pessoas da casa: 1 a 8, editável por ela.
      await tx.query("update public.profiles set household_size = 4 where id = $1", [ANA]);
      await expectDenied(tx, "update public.profiles set household_size = 9 where id = $1", [ANA], /check/);
      // A função só mexe no perfil de quem a chama.
      expect((await tx.query("select 1 from public.profiles where id = $1", [BIA])).rows).toHaveLength(0);
    });
    await as("anon", async (tx) => {
      await expectDenied(tx, "select public.complete_onboarding()", [], /permission denied/);
    });
  });

  it("conteúdos: o público só vê o que está publicado; a administração vê os rascunhos", async () => {
    expect(await as("anon", async (tx) => (await tx.query("select * from public.recipes")).rows.length)).toBe(0);
    expect(await as(ANA, async (tx) => (await tx.query("select * from public.recipes")).rows.length, "admin")).toBe(6);
    await as(ANA, async (tx) => {
      await expect(tx.query("update public.recipes set kcal = 1")).resolves.toMatchObject({ affectedRows: 0 });
    });
  });

  it("fotografias: só na pasta da própria utilizadora", async () => {
    await as(ANA, async (tx) => {
      await tx.query("insert into storage.objects (bucket_id, name) values ('meal-photos', $1)", [`${ANA}/almoco.jpg`]);
      await expectDenied(tx, "insert into storage.objects (bucket_id, name) values ('meal-photos', $1)", [`${BIA}/almoco.jpg`], /row-level security/);
    });
  });
});

/** Como o servidor (sem RLS), numa transação desfeita no fim. */
async function asServer(fn: (tx: Transaction) => Promise<void>) {
  await db
    .transaction(async (tx) => {
      await fn(tx);
      await tx.rollback();
    })
    .catch((e) => {
      if (!String(e).includes("rollback")) throw e;
    });
}

describe("planos e conteúdos (fase 4)", () => {
  it("um treino só é publicado com exercícios e com vídeo ou imagem em todos eles", async () => {
    await asServer(async (tx) => {
      await tx.query("update public.workouts set image_url = 'https://exemplo.pt/t.jpg', reviewed_at = now() where slug = 'exemplo-forca-iniciante-20'");
      await expectDenied(tx, "update public.workouts set published = true where slug = 'exemplo-forca-iniciante-20'", [], /vídeo ou imagem/);
      await tx.query(
        `update public.exercises set image_url = 'https://exemplo.pt/e.jpg'
         where id in (select we.exercise_id from public.workout_exercises we join public.workouts w on w.id = we.workout_id where w.slug = 'exemplo-forca-iniciante-20')`,
      );
      await tx.query("update public.workouts set published = true where slug = 'exemplo-forca-iniciante-20'");
      const { rows } = await tx.query<{ published: boolean }>("select published from public.workouts where slug = 'exemplo-forca-iniciante-20'");
      expect(rows[0].published).toBe(true);
      await expectDenied(
        tx,
        `insert into public.workouts (slug, title, category, level, duration_minutes, image_url, reviewed_at, published)
         values ('vazio', '{"pt-PT": "Vazio"}', 'mobility', 'beginner', 10, 'https://exemplo.pt/v.jpg', now(), true)`,
        [],
        /sem exercícios/,
      );
    });
  });

  it("sintomas no perfil e nas receitas só com o vocabulário do quiz", async () => {
    await as(ANA, async (tx) => {
      await tx.query("update public.profiles set main_symptom = 'insomnia', symptoms = array['insomnia', 'hot_flashes'] where id = $1", [ANA]);
      const me = (await tx.query<{ main_symptom: string; symptoms: string[] }>("select main_symptom, symptoms from public.profiles where id = $1", [ANA])).rows[0];
      expect(me).toEqual({ main_symptom: "insomnia", symptoms: ["insomnia", "hot_flashes"] });
      await expectDenied(tx, "update public.profiles set main_symptom = 'weight_gain' where id = $1", [ANA], /check/);
      await expectDenied(tx, "update public.profiles set symptoms = array['weight_gain'] where id = $1", [ANA], /check/);
    });
    await asServer(async (tx) => {
      await expectDenied(tx, "update public.recipes set helps_symptoms = array['weight_gain'] where slug = 'exemplo-sopa-lentilhas'", [], /check/);
    });
  });

  it("os exemplos de desenvolvimento usam o vocabulário certo de sintomas", async () => {
    const { rows } = await db.query<{ n: number }>("select count(*)::int n from public.recipes where 'belly_weight' = any (helps_symptoms)");
    expect(rows[0].n).toBeGreaterThan(0);
  });
});

describe("Fase 5: inteligência", () => {
  it("lotes, alertas de orçamento e gasto do mês: invisíveis para o browser", async () => {
    await db.query("insert into public.ai_batches (id, kind, status, request_count) values ('msgbatch_1', 'weekly_report', 'pending', 3)");
    await db.query("insert into public.ai_budget_alerts (month, level) values ('2026-12', 80)");
    await db.query(
      "insert into public.ai_usage (user_id, feature, model, input_tokens, output_tokens, estimated_cost_usd, stop_reason) values ($1, 'assistant', 'claude-opus-5-5', 10, 10, 1.25, 'end_turn')",
      [ANA],
    );
    await as(ANA, async (tx) => {
      expect((await tx.query("select * from public.ai_batches")).rows).toHaveLength(0);
      expect((await tx.query("select * from public.ai_budget_alerts")).rows).toHaveLength(0);
      await expectDenied(tx, "insert into public.ai_batches (id, kind, status) values ('x', 'weekly_report', 'pending')", [], /row-level security|permission denied/);
      await expectDenied(tx, "select public.ai_month_spend()", [], /permission denied/);
    });
    const admin = await as(ANA, async (tx) => (await tx.query("select * from public.ai_batches")).rows.length, "admin");
    expect(admin).toBe(1);
    const spend = await db.query<{ s: string }>("select public.ai_month_spend()::text s");
    expect(Number(spend.rows[0].s)).toBeGreaterThanOrEqual(1.25);
    // O mesmo alerta não é enviado duas vezes no mesmo mês.
    await expect(db.query("insert into public.ai_budget_alerts (month, level) values ('2026-12', 80)")).rejects.toThrow(/duplicate|unique/);
  });

  it("um só relatório semanal por pessoa e por semana; ela lê os seus, não os de outra", async () => {
    await db.query("insert into public.insights (user_id, week_start, kind, text, data) values ($1, '2026-12-07', 'weekly_report', 'texto', '{}')", [ANA]);
    await expect(
      db.query("insert into public.insights (user_id, week_start, kind, text, data) values ($1, '2026-12-07', 'weekly_report', 'outro', '{}')", [ANA]),
    ).rejects.toThrow(/duplicate|unique/);
    expect(await as(ANA, async (tx) => (await tx.query("select * from public.insights where kind = 'weekly_report'")).rows.length)).toBe(1);
    expect(await as(BIA, async (tx) => (await tx.query("select * from public.insights")).rows.length)).toBe(0);
  });

  it("registo de refeições: cada uma grava e apaga só as suas", async () => {
    await as(ANA, async (tx) => {
      await tx.query("insert into public.meal_logs (user_id, date, source, foods, kcal, confirmed) values ($1, current_date, 'photo', '[]', 400, true)", [ANA]);
      expect((await tx.query("select * from public.meal_logs")).rows).toHaveLength(1);
      await expectDenied(tx, "insert into public.meal_logs (user_id, date, source, foods) values ($1, current_date, 'manual', '[]')", [BIA], /row-level security/);
    });
  });

  it("o texto do resultado do quiz tem limite de tamanho", async () => {
    const { rows } = await db.query<{ id: string }>("insert into public.quiz_sessions (email) values ('t@exemplo.pt') returning id");
    await expect(db.query("update public.quiz_sessions set result_text = repeat('a', 2001) where id = $1", [rows[0].id])).rejects.toThrow(/check/);
  });
});

describe("Fase 6: retenção e crescimento", () => {
  it("registo de notificações: invisível para o browser e nunca a mesma duas vezes no mesmo dia", async () => {
    await asServer(async (tx) => {
      await tx.query("insert into public.notification_log (user_id, local_date, kind, channel) values ($1, '2026-12-09', 'checkin', 'push')", [ANA]);
      await tx.exec("savepoint s");
      await expect(tx.query("insert into public.notification_log (user_id, local_date, kind, channel) values ($1, '2026-12-09', 'checkin', 'push')", [ANA])).rejects.toThrow(/duplicate|unique/);
      await tx.exec("rollback to savepoint s");
    });
    await as(ANA, async (tx) => {
      expect((await tx.query("select * from public.notification_log")).rows).toHaveLength(0);
      await expectDenied(tx, "insert into public.notification_log (user_id, local_date, kind, channel) values ($1, current_date, 'water', 'push')", [ANA], /row-level security|permission denied/);
    });
  });

  it("email do relatório: ligado por omissão e ela pode desligar", async () => {
    await as(ANA, async (tx) => {
      expect((await tx.query<{ weekly_email: boolean }>("select weekly_email from public.profiles where id = $1", [ANA])).rows[0].weekly_email).toBe(true);
      await tx.query("update public.profiles set weekly_email = false where id = $1", [ANA]);
      expect((await tx.query<{ weekly_email: boolean }>("select weekly_email from public.profiles where id = $1", [ANA])).rows[0].weekly_email).toBe(false);
    });
  });

  it("conquistas: ela vê as suas, mas só o servidor as atribui", async () => {
    await db.query("insert into public.user_achievements (user_id, achievement_id) values ($1, 'first_week')", [BIA]);
    await as(ANA, async (tx) => {
      expect((await tx.query("select * from public.achievements")).rows).toHaveLength(8);
      expect((await tx.query("select * from public.user_achievements")).rows).toHaveLength(0);
      await expectDenied(tx, "insert into public.user_achievements (user_id, achievement_id) values ($1, 'checkins_30')", [ANA], /row-level security|permission denied/);
    });
    expect(await as(BIA, async (tx) => (await tx.query("select * from public.user_achievements")).rows.length)).toBe(1);
  });

  it("convites: um código por pessoa, várias amigas por código, criadas só pelo servidor", async () => {
    await asServer(async (tx) => {
      await tx.query("insert into public.referral_codes (user_id, code) values ($1, 'ANACODE2')", [ANA]);
      await tx.exec("savepoint s");
      await expect(tx.query("insert into public.referral_codes (user_id, code) values ($1, 'ANACODE2')", [BIA])).rejects.toThrow(/duplicate|unique/);
      await tx.exec("rollback to savepoint s");
      await tx.query("insert into public.referrals (referrer_id, code, referred_id, status) values ($1, 'ANACODE2', $2, 'joined')", [ANA, BIA]);
      // A mesma amiga não pode ser ligada duas vezes.
      await tx.exec("savepoint t");
      await expect(tx.query("insert into public.referrals (referrer_id, code, referred_id, status) values ($1, 'ANACODE2', $2, 'joined')", [ANA, BIA])).rejects.toThrow(/duplicate|unique/);
      await tx.exec("rollback to savepoint t");
      // Outra amiga com o mesmo código: permitido.
      await tx.query("insert into public.referrals (referrer_id, code, status) values ($1, 'ANACODE2', 'joined')", [ANA]);
    });
    await db.query("insert into public.referral_codes (user_id, code) values ($1, 'ANACODE2')", [ANA]);
    await as(ANA, async (tx) => {
      expect((await tx.query("select code from public.referral_codes")).rows).toEqual([{ code: "ANACODE2" }]);
      await expectDenied(tx, "insert into public.referrals (referrer_id, code, status) values ($1, 'ANACODE2', 'pending')", [ANA], /row-level security|permission denied/);
      await expectDenied(tx, "insert into public.referral_codes (user_id, code) values ($1, 'OUTRO234')", [ANA], /row-level security|permission denied|duplicate/);
    });
    expect(await as(BIA, async (tx) => (await tx.query("select * from public.referral_codes")).rows.length)).toBe(0);
  });

  it("retenção por coorte: só o servidor, com a percentagem por semana", async () => {
    await asServer(async (tx) => {
      await tx.query("update public.profiles set onboarding_completed_at = date_trunc('week', now()) - interval '14 days' + interval '10 hours' where id = $1", [ANA]);
      const cohort = (await tx.query<{ c: string }>("select (date_trunc('week', now()) - interval '14 days')::date::text c")).rows[0].c;
      await tx.query("insert into public.checkins (user_id, date, sleep) values ($1, $2::date, 3), ($1, $2::date + 8, 3)", [ANA, cohort]);
      const { rows } = await tx.query<{ cohort: string; size: number; week: number; active: number }>("select cohort::text, size, week, active from public.admin_retention(8)");
      const mine = rows.filter((r) => r.cohort === cohort);
      expect(mine.map((r) => [r.week, r.active])).toEqual([
        [0, 1],
        [1, 1],
        [2, 0],
      ]);
      expect(mine[0].size).toBe(1);
    });
    await as(ANA, async (tx) => expectDenied(tx, "select * from public.admin_retention(8)", [], /permission denied/), "admin");
  });

  it("biblioteca: entra como rascunho, pode correr duas vezes e publica-se depois da revisão", async () => {
    const sql = readFileSync(path.join(root, "supabase/conteudo/biblioteca.sql"), "utf8");
    await db.exec(sql);
    await db.exec(sql);
    const count = async (q: string) => Number((await db.query<{ n: number }>(q)).rows[0].n);
    expect(await count("select count(*)::int n from public.recipes where not is_sample")).toBeGreaterThanOrEqual(120);
    expect(await count("select count(*)::int n from public.recipes where not is_sample and published")).toBe(0);
    expect(await count("select count(*)::int n from public.workouts where not is_sample")).toBeGreaterThanOrEqual(40);
    expect(await count("select count(*)::int n from public.recipes r where not is_sample and not exists (select 1 from public.recipe_ingredients i where i.recipe_id = r.id)")).toBe(0);
    expect(await count("select count(*)::int n from public.workouts w where not is_sample and not exists (select 1 from public.workout_exercises e where e.workout_id = w.id)")).toBe(0);
    // Rascunhos não aparecem a quem usa a app.
    expect(await as(ANA, async (tx) => (await tx.query("select id from public.recipes where not is_sample")).rows.length)).toBe(0);
    await asServer(async (tx) => {
      await tx.query("update public.recipes set published = true, reviewed_by = 'Nutricionista', reviewed_at = now() where not is_sample");
      await tx.query("update public.workouts set reviewed_at = now() where not is_sample");
      await tx.query("update public.workouts set published = true where not is_sample");
      expect(Number((await tx.query<{ n: number }>("select count(*)::int n from public.workouts where published and not is_sample")).rows[0].n)).toBeGreaterThanOrEqual(40);
    });
  });
});

