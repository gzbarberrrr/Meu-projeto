-- NutriPhase · esquema base (fase 1)
-- Regra: todas as tabelas do esquema public têm RLS ativa (ver 20261209000002_rls.sql).
-- Os identificadores estão em inglês (código); os textos visíveis vivem nos ficheiros de tradução.

-- ---------------------------------------------------------------------------
-- Tipos
-- ---------------------------------------------------------------------------
create type public.menopause_phase as enum ('perimenopause', 'menopause', 'postmenopause', 'surgical_or_treatment', 'unknown');
create type public.hrt_status as enum ('yes', 'no', 'considering', 'prefer_not_to_say');
create type public.main_goal as enum ('lose_weight', 'more_energy', 'sleep_better', 'strength_and_bones', 'manage_symptoms');
create type public.activity_level as enum ('sedentary', 'light', 'moderate', 'active', 'very_active');
create type public.strength_experience as enum ('never', 'sometimes', 'regularly');
create type public.cooking_time as enum ('min_15', 'min_30', 'enjoys_cooking');
create type public.meal_type as enum ('breakfast', 'morning_snack', 'lunch', 'afternoon_snack', 'dinner');
create type public.consent_kind as enum ('terms', 'health_data', 'marketing', 'analytics', 'ai_features');
create type public.meal_log_source as enum ('plan', 'photo', 'manual');
create type public.workout_category as enum ('strength', 'walking_low_impact', 'mobility', 'pelvic_floor', 'breathing');
create type public.workout_level as enum ('absolute_beginner', 'beginner', 'intermediate');
create type public.subscription_plan as enum ('monthly', 'annual');
create type public.ai_role as enum ('user', 'assistant');

-- ---------------------------------------------------------------------------
-- Funções auxiliares
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- Administração: papel guardado em app_metadata (só o servidor o pode definir).
create or replace function public.is_admin()
returns boolean language sql stable as $$
  select coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false);
$$;

-- ---------------------------------------------------------------------------
-- Perfis
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text check (char_length(name) between 1 and 60),
  birth_date date,
  country text check (country in ('PT', 'BR') or country is null),
  locale text not null default 'pt-PT' check (locale in ('pt-PT', 'pt-BR')),
  timezone text not null default 'Europe/Lisbon',
  phase public.menopause_phase,
  hrt public.hrt_status,
  goal public.main_goal,
  height_cm numeric(5, 1) check (height_cm between 120 and 220),
  limitations text[] not null default '{}' check (limitations <@ array['knees', 'back', 'shoulders', 'pelvic_floor']),
  restrictions text[] not null default '{}' check (restrictions <@ array['vegetarian', 'lactose_free', 'gluten_free', 'fish_free']),
  foods_to_avoid text[] not null default '{}',
  cooking_time public.cooking_time,
  activity_level public.activity_level,
  strength_experience public.strength_experience,
  hide_calories boolean not null default false,
  ai_enabled boolean not null default false,
  -- Identificador anónimo para analítica e IA (nunca o id real, nome ou email).
  anon_id uuid not null default gen_random_uuid() unique,
  onboarding_completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 18+ obrigatório, também na base de dados.
create or replace function public.enforce_adult_birth_date()
returns trigger language plpgsql as $$
begin
  if new.birth_date is not null then
    if new.birth_date > (current_date - interval '18 years')::date then
      raise exception 'A NutriPhase é só para maiores de 18 anos.' using errcode = 'check_violation';
    end if;
    if new.birth_date < date '1900-01-01' then
      raise exception 'Data de nascimento inválida.' using errcode = 'check_violation';
    end if;
  end if;
  return new;
end;
$$;

create trigger profiles_adult before insert or update of birth_date on public.profiles
  for each row execute function public.enforce_adult_birth_date();
create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Consentimentos (RGPD): registo só de acrescentar; o estado atual é o mais recente por tipo.
-- ---------------------------------------------------------------------------
create table public.consents (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  kind public.consent_kind not null,
  version text not null,
  granted boolean not null,
  created_at timestamptz not null default now()
);
create index consents_user_kind_idx on public.consents (user_id, kind, created_at desc);

create view public.current_consents with (security_invoker = true) as
  select distinct on (user_id, kind) user_id, kind, version, granted, created_at
  from public.consents
  order by user_id, kind, created_at desc;

-- Cria o perfil e regista a aceitação dos termos quando a conta é criada.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  birth text := meta ->> 'birth_date';
  loc text := meta ->> 'locale';
begin
  insert into public.profiles (id, name, birth_date, locale, country)
  values (
    new.id,
    nullif(left(trim(meta ->> 'name'), 60), ''),
    case when birth ~ '^\d{4}-\d{2}-\d{2}$' then birth::date end,
    case when loc in ('pt-PT', 'pt-BR') then loc else 'pt-PT' end,
    case when loc = 'pt-BR' then 'BR' else 'PT' end
  );
  if meta ? 'terms_version' then
    insert into public.consents (user_id, kind, version, granted)
    values (new.id, 'terms', meta ->> 'terms_version', true);
  end if;
  return new;
end;
$$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Metas diárias: fonte única de verdade dos números (calculateTargets escreve aqui).
-- ---------------------------------------------------------------------------
create table public.daily_targets (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  start_date date not null,
  kcal integer not null check (kcal >= 1300),
  protein_g integer not null check (protein_g > 0),
  carbs_g integer not null check (carbs_g >= 0),
  fat_g integer not null check (fat_g >= 0),
  fiber_g integer not null check (fiber_g >= 25),
  calcium_mg integer not null check (calcium_mg > 0),
  water_ml integer not null check (water_ml > 0),
  steps integer not null check (steps > 0),
  rules_version text not null,
  created_at timestamptz not null default now(),
  unique (user_id, start_date)
);

create table public.weight_logs (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  date date not null,
  weight_kg numeric(5, 2) check (weight_kg between 30 and 300),
  waist_cm numeric(5, 1) check (waist_cm between 40 and 200),
  created_at timestamptz not null default now(),
  unique (user_id, date),
  check (weight_kg is not null or waist_cm is not null)
);

create table public.checkins (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  date date not null,
  sleep smallint check (sleep between 1 and 5),
  energy smallint check (energy between 1 and 5),
  mood text check (mood in ('very_low', 'low', 'okay', 'good', 'great')),
  symptoms jsonb not null default '[]'::jsonb check (jsonb_typeof(symptoms) = 'array'),
  hot_flashes_count smallint check (hot_flashes_count between 0 and 50),
  period_today boolean,
  hrt_taken boolean,
  supplements_taken boolean,
  alcohol boolean,
  caffeine boolean,
  note text check (char_length(note) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, date)
);
create trigger checkins_updated_at before update on public.checkins
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Conteúdos (receitas e treinos). Textos em jsonb {"pt-PT": "...", "pt-BR": "..."}.
-- Nada é publicado sem imagem própria nem sem revisão.
-- ---------------------------------------------------------------------------
create table public.recipes (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title jsonb not null,
  summary jsonb,
  instructions jsonb not null default '{}'::jsonb,
  meal_types public.meal_type[] not null,
  kcal integer not null check (kcal > 0),
  protein_g numeric(5, 1) not null check (protein_g >= 0),
  carbs_g numeric(5, 1) not null check (carbs_g >= 0),
  fat_g numeric(5, 1) not null check (fat_g >= 0),
  fiber_g numeric(5, 1) not null check (fiber_g >= 0),
  calcium_mg integer not null default 0 check (calcium_mg >= 0),
  prep_minutes smallint not null check (prep_minutes > 0),
  servings smallint not null default 1 check (servings > 0),
  -- Restrições que a receita cumpre (ex.: 'vegetarian' = adequada a vegetarianas).
  suitable_for text[] not null default '{}' check (suitable_for <@ array['vegetarian', 'lactose_free', 'gluten_free', 'fish_free']),
  benefits text[] not null default '{}' check (benefits <@ array['high_protein', 'bone_health', 'light_dinner_for_sleep', 'phytoestrogens', 'fiber', 'no_spicy']),
  helps_symptoms text[] not null default '{}',
  regions text[] not null default array['PT', 'BR'] check (regions <@ array['PT', 'BR']),
  image_url text,
  is_sample boolean not null default false,
  published boolean not null default false,
  reviewed_by text,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  check (not published or (image_url is not null and reviewed_at is not null))
);

create table public.recipe_ingredients (
  id bigint generated always as identity primary key,
  recipe_id uuid not null references public.recipes (id) on delete cascade,
  position smallint not null,
  name jsonb not null,
  quantity numeric(8, 2),
  unit text,
  -- Nulo = igual nas duas regiões; 'PT' ou 'BR' = versão regional do ingrediente.
  region text check (region in ('PT', 'BR')),
  supermarket_section text not null default 'other'
    check (supermarket_section in ('produce', 'meat_fish', 'dairy', 'bakery', 'pantry', 'frozen', 'other')),
  unique (recipe_id, position, region)
);

create table public.workouts (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title jsonb not null,
  description jsonb,
  category public.workout_category not null,
  level public.workout_level not null,
  duration_minutes smallint not null check (duration_minutes in (5, 10, 20, 30)),
  low_energy_friendly boolean not null default false,
  -- Limitações para as quais este treino NÃO serve (ex.: saltos com 'knees').
  unsuitable_for text[] not null default '{}' check (unsuitable_for <@ array['knees', 'back', 'shoulders', 'pelvic_floor']),
  image_url text,
  is_sample boolean not null default false,
  published boolean not null default false,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  check (not published or (image_url is not null and reviewed_at is not null))
);

create table public.exercises (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name jsonb not null,
  instructions jsonb not null,
  easier_version jsonb,
  harder_version jsonb,
  video_url text,
  image_url text,
  unsuitable_for text[] not null default '{}' check (unsuitable_for <@ array['knees', 'back', 'shoulders', 'pelvic_floor']),
  is_sample boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.workout_exercises (
  workout_id uuid not null references public.workouts (id) on delete cascade,
  position smallint not null,
  exercise_id uuid not null references public.exercises (id) on delete restrict,
  sets smallint check (sets > 0),
  reps smallint check (reps > 0),
  seconds smallint check (seconds > 0),
  rest_seconds smallint check (rest_seconds >= 0),
  primary key (workout_id, position),
  check (reps is not null or seconds is not null)
);

-- ---------------------------------------------------------------------------
-- Planos (gerados no servidor; a utilizadora só marca "feito").
-- ---------------------------------------------------------------------------
create table public.meal_plans (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  week_start date not null,
  day date not null,
  meal_type public.meal_type not null,
  recipe_id uuid not null references public.recipes (id),
  done boolean not null default false,
  done_at timestamptz,
  unique (user_id, day, meal_type)
);
create index meal_plans_user_week_idx on public.meal_plans (user_id, week_start);

create table public.workout_plans (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  week_start date not null,
  day date not null,
  workout_id uuid not null references public.workouts (id),
  done boolean not null default false,
  actual_minutes smallint check (actual_minutes between 0 and 300),
  unique (user_id, day, workout_id)
);
create index workout_plans_user_week_idx on public.workout_plans (user_id, week_start);

create table public.meal_logs (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  date date not null,
  source public.meal_log_source not null,
  meal_type public.meal_type,
  foods jsonb not null default '[]'::jsonb,
  kcal integer check (kcal >= 0),
  protein_g numeric(5, 1),
  carbs_g numeric(5, 1),
  fat_g numeric(5, 1),
  confirmed boolean not null default false,
  -- Só preenchido se ela escolher guardar a fotografia.
  photo_path text,
  created_at timestamptz not null default now()
);
create index meal_logs_user_date_idx on public.meal_logs (user_id, date);

create table public.insights (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  week_start date not null,
  kind text not null check (kind in ('correlation', 'weekly_report')),
  text text not null,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index insights_user_week_idx on public.insights (user_id, week_start);

create table public.achievements (
  id text primary key,
  title jsonb not null,
  description jsonb not null,
  sort smallint not null
);

create table public.user_achievements (
  user_id uuid not null references auth.users (id) on delete cascade,
  achievement_id text not null references public.achievements (id),
  earned_at timestamptz not null default now(),
  primary key (user_id, achievement_id)
);

-- ---------------------------------------------------------------------------
-- Subscrições, funil e indicações
-- ---------------------------------------------------------------------------
create table public.subscriptions (
  user_id uuid primary key references auth.users (id) on delete cascade,
  stripe_customer_id text unique,
  stripe_subscription_id text unique,
  status text not null check (status in ('trialing', 'active', 'past_due', 'canceled', 'unpaid', 'incomplete', 'incomplete_expired', 'paused')),
  plan public.subscription_plan,
  current_period_end timestamptz,
  in_trial boolean not null default false,
  cancel_at_period_end boolean not null default false,
  updated_at timestamptz not null default now()
);
create trigger subscriptions_updated_at before update on public.subscriptions
  for each row execute function public.set_updated_at();

-- Acesso pago da utilizadora com sessão (inclui período experimental).
create or replace function public.has_active_subscription()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.subscriptions s
    where s.user_id = auth.uid()
      and s.status in ('active', 'trialing')
      and (s.current_period_end is null or s.current_period_end > now())
  );
$$;

-- Quiz anónimo: só o servidor (chave de serviço) lê e escreve.
create table public.quiz_sessions (
  id uuid primary key default gen_random_uuid(),
  answers jsonb not null default '{}'::jsonb,
  email text,
  user_id uuid references auth.users (id) on delete set null,
  converted boolean not null default false,
  locale text not null default 'pt-PT' check (locale in ('pt-PT', 'pt-BR')),
  utm_source text,
  utm_medium text,
  utm_campaign text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index quiz_sessions_email_idx on public.quiz_sessions (lower(email));
create trigger quiz_sessions_updated_at before update on public.quiz_sessions
  for each row execute function public.set_updated_at();

create table public.referrals (
  id bigint generated always as identity primary key,
  referrer_id uuid not null references auth.users (id) on delete cascade,
  code text not null unique check (code ~ '^[A-Z0-9]{6,12}$'),
  referred_id uuid references auth.users (id) on delete set null,
  status text not null default 'pending' check (status in ('pending', 'joined', 'rewarded')),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- IA (fase 5): conversas guardadas na nossa base de dados (UE).
-- ---------------------------------------------------------------------------
create table public.ai_conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text,
  summary text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index ai_conversations_user_idx on public.ai_conversations (user_id, updated_at desc);
create trigger ai_conversations_updated_at before update on public.ai_conversations
  for each row execute function public.set_updated_at();

create table public.ai_messages (
  id bigint generated always as identity primary key,
  conversation_id uuid not null references public.ai_conversations (id) on delete cascade,
  role public.ai_role not null,
  -- Conteúdo completo (incluindo blocos de ferramentas e de pensamento), reenviado tal como veio.
  content jsonb not null,
  feedback smallint check (feedback in (-1, 1)),
  created_at timestamptz not null default now()
);
create index ai_messages_conversation_idx on public.ai_messages (conversation_id, id);

create table public.ai_usage (
  id bigint generated always as identity primary key,
  user_id uuid references auth.users (id) on delete set null,
  feature text not null check (feature in ('assistant', 'meal_photo', 'weekly_report', 'quiz_result', 'insight_text', 'admin_draft')),
  model text not null,
  input_tokens integer not null default 0,
  output_tokens integer not null default 0,
  cache_read_tokens integer not null default 0,
  cache_write_tokens integer not null default 0,
  estimated_cost_usd numeric(10, 6) not null default 0,
  stop_reason text,
  created_at timestamptz not null default now()
);
create index ai_usage_user_day_idx on public.ai_usage (user_id, feature, created_at);
create index ai_usage_created_idx on public.ai_usage (created_at);
