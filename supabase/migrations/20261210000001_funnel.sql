-- NutriPhase · fase 2: funil (quiz, pagamento, emails)

-- Quiz: nome, consentimentos dados no ecrã do email e ligação ao pagamento.
alter table public.quiz_sessions
  add column name text check (char_length(name) <= 60),
  add column consents jsonb not null default '{}'::jsonb,
  add column current_step smallint not null default 0,
  add column completed_at timestamptz,
  add column email_captured_at timestamptz,
  add column checkout_session_id text unique,
  add column auto_login_used_at timestamptz,
  add column unsubscribed_at timestamptz;

create index quiz_sessions_recovery_idx on public.quiz_sessions (email_captured_at)
  where email is not null and not converted and unsubscribed_at is null;

-- Fim do período experimental e lembrete "faltam 2 dias".
alter table public.subscriptions
  add column trial_end timestamptz,
  add column trial_reminder_sent_at timestamptz;

-- Eventos do Stripe já tratados (os webhooks podem chegar repetidos ou fora de ordem).
create table public.stripe_events (
  id text primary key,
  type text not null,
  received_at timestamptz not null default now()
);
alter table public.stripe_events enable row level security;

-- Registo dos emails enviados (cada email da sequência só sai uma vez).
create table public.email_log (
  id bigint generated always as identity primary key,
  quiz_session_id uuid references public.quiz_sessions (id) on delete cascade,
  user_id uuid references auth.users (id) on delete cascade,
  template text not null,
  status text not null check (status in ('sent', 'skipped', 'failed')),
  provider_id text,
  created_at timestamptz not null default now(),
  check (quiz_session_id is not null or user_id is not null)
);
create unique index email_log_quiz_template_idx on public.email_log (quiz_session_id, template) where quiz_session_id is not null;
create unique index email_log_user_template_idx on public.email_log (user_id, template) where user_id is not null and quiz_session_id is null;
alter table public.email_log enable row level security;

create policy "emails: administração lê" on public.email_log
  for select to authenticated using (public.is_admin());
create policy "eventos stripe: administração lê" on public.stripe_events
  for select to authenticated using (public.is_admin());

-- Só se entra automaticamente depois de pagar quando a conta foi criada por esse pagamento
-- (impede que alguém pague com o email de outra pessoa e entre na conta dela).
alter table public.quiz_sessions add column account_created_at_checkout boolean not null default false;

-- Encontrar a conta pelo email (só a chave de serviço).
create or replace function public.user_id_by_email(p_email text)
returns uuid language sql stable security definer set search_path = '' as $$
  select id from auth.users where lower(email) = lower(p_email) limit 1;
$$;
revoke execute on function public.user_id_by_email(text) from public, anon, authenticated;
grant execute on function public.user_id_by_email(text) to service_role;
