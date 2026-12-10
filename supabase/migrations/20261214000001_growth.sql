-- NutriPhase · Fase 6: retenção e crescimento

-- ---------------------------------------------------------------------------
-- Notificações: registo do que foi enviado (no máximo 2 por dia e nunca repetidas).
-- Só o servidor lê e escreve.
-- ---------------------------------------------------------------------------
create table public.notification_log (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  local_date date not null,
  kind text not null check (kind in ('checkin', 'water', 'workout', 'bedtime', 'dinner', 'weekly_report', 'weekly_email')),
  channel text not null check (channel in ('push', 'email')),
  status text not null default 'sent' check (status in ('sent', 'skipped', 'failed')),
  created_at timestamptz not null default now(),
  unique (user_id, local_date, kind)
);
create index notification_log_user_date_idx on public.notification_log (user_id, local_date);
alter table public.notification_log enable row level security;

-- Email do relatório semanal (serviço, não marketing): ligado por omissão e desligável em "Eu".
alter table public.profiles add column weekly_email boolean not null default true;
grant update (weekly_email) on public.profiles to authenticated;

-- ---------------------------------------------------------------------------
-- Convidar uma amiga: um código por pessoa; uma linha em `referrals` por cada amiga que entra.
-- ---------------------------------------------------------------------------
create table public.referral_codes (
  user_id uuid primary key references auth.users (id) on delete cascade,
  code text not null unique check (code ~ '^[A-Z0-9]{6,12}$'),
  created_at timestamptz not null default now()
);
alter table public.referral_codes enable row level security;
create policy "códigos de convite: ver o próprio" on public.referral_codes
  for select to authenticated using (user_id = (select auth.uid()));

alter table public.referrals drop constraint referrals_code_key;
alter table public.referrals
  add column stripe_checkout_session_id text unique,
  add column rewarded_at timestamptz,
  add column reward_cents integer check (reward_cents >= 0),
  add column reward_currency text;
create unique index referrals_referred_idx on public.referrals (referred_id) where referred_id is not null;
create index referrals_referrer_idx on public.referrals (referrer_id);
-- As linhas passam a ser criadas só pelo servidor (depois do pagamento da amiga).
drop policy "indicações: criar o próprio código" on public.referrals;
revoke insert, update, delete on public.referrals from authenticated, anon;

-- ---------------------------------------------------------------------------
-- Painel interno: retenção semanal por coorte (semana em que acabou o onboarding).
-- Só o servidor (service role) chama, depois de confirmar que é a administração.
-- ---------------------------------------------------------------------------
create or replace function public.admin_retention(p_weeks integer default 8)
returns table (cohort date, size integer, week integer, active integer)
language sql
stable
security definer
set search_path = public
as $$
  with cohorts as (
    select p.id as user_id, date_trunc('week', p.onboarding_completed_at)::date as cohort
    from public.profiles p
    where p.onboarding_completed_at is not null
      and p.onboarding_completed_at >= date_trunc('week', now()) - make_interval(weeks => p_weeks - 1)
  ),
  sizes as (select c.cohort, count(*)::integer as size from cohorts c group by c.cohort),
  activity as (
    select c.cohort, ((ch.date - c.cohort) / 7)::integer as week, count(distinct ch.user_id)::integer as active
    from cohorts c
    join public.checkins ch on ch.user_id = c.user_id and ch.date >= c.cohort
    group by 1, 2
  )
  select s.cohort, s.size, w.week, coalesce(a.active, 0) as active
  from sizes s
  cross join generate_series(0, p_weeks - 1) as w(week)
  left join activity a on a.cohort = s.cohort and a.week = w.week
  where s.cohort + w.week * 7 <= current_date
  order by s.cohort, w.week;
$$;
revoke execute on function public.admin_retention(integer) from public, anon, authenticated;
