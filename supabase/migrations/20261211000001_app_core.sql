-- NutriPhase · Fase 3: núcleo da app (onboarding, Hoje, Sentir, Eu)

-- Preferências da utilizadora
alter table public.profiles
  -- Lembretes: {"checkin": {"on": true, "time": "08:30"}, "water": {...}, "workout": {...}, "bedtime": {...}}
  add column reminders jsonb not null default '{}'::jsonb check (jsonb_typeof(reminders) = 'object'),
  -- O registo de peso pode ficar escondido (nunca é obrigatório).
  add column hide_weight boolean not null default false;

grant update (reminders, hide_weight) on public.profiles to authenticated;

-- Água do dia (botões de +250 ml). Uma linha por dia.
create table public.water_logs (
  user_id uuid not null references auth.users (id) on delete cascade,
  date date not null,
  ml integer not null default 0 check (ml between 0 and 10000),
  updated_at timestamptz not null default now(),
  primary key (user_id, date)
);
alter table public.water_logs enable row level security;
create policy "água: gerir a própria" on public.water_logs
  for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
grant select, insert, update, delete on public.water_logs to authenticated;

-- Subscrições de notificações (Web Push). O envio chega na fase 6; aqui só se guarda a autorização.
create table public.push_subscriptions (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);
alter table public.push_subscriptions enable row level security;
create policy "notificações: gerir as próprias" on public.push_subscriptions
  for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
grant select, insert, delete on public.push_subscriptions to authenticated;

-- Fim do onboarding: só pela própria, só uma vez (a coluna não é editável diretamente).
create or replace function public.complete_onboarding()
returns timestamptz
language sql
security definer
set search_path = ''
as $$
  update public.profiles
     set onboarding_completed_at = coalesce(onboarding_completed_at, now())
   where id = (select auth.uid())
  returning onboarding_completed_at;
$$;
revoke execute on function public.complete_onboarding() from public, anon;
grant execute on function public.complete_onboarding() to authenticated;
