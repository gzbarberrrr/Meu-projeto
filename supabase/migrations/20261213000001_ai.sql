-- NutriPhase · Fase 5: ligação ao Claude

-- Texto personalizado do resultado do quiz (gerado uma vez por sessão; alternativa: texto-modelo).
alter table public.quiz_sessions
  add column result_text text check (char_length(result_text) <= 2000),
  add column result_text_at timestamptz;

-- Lotes da Batches API (relatório semanal). Só o servidor lê e escreve.
create table public.ai_batches (
  id text primary key,
  kind text not null check (kind in ('weekly_report')),
  status text not null default 'pending' check (status in ('pending', 'done', 'failed')),
  request_count integer not null default 0,
  created_at timestamptz not null default now(),
  finished_at timestamptz
);
alter table public.ai_batches enable row level security;
create policy "lotes de IA: administração lê" on public.ai_batches
  for select to authenticated using (public.is_admin());

-- Avisos do teto mensal de gasto (um por mês e por nível), para não repetir o email.
create table public.ai_budget_alerts (
  month text not null check (month ~ '^\d{4}-\d{2}$'),
  level smallint not null check (level in (80, 100)),
  created_at timestamptz not null default now(),
  primary key (month, level)
);
alter table public.ai_budget_alerts enable row level security;
create policy "avisos de gasto: administração lê" on public.ai_budget_alerts
  for select to authenticated using (public.is_admin());

-- Um relatório semanal por semana; as ligações descobertas, no máximo uma de cada tipo por semana.
create unique index insights_weekly_report_idx on public.insights (user_id, week_start) where kind = 'weekly_report';
create unique index insights_correlation_idx on public.insights (user_id, week_start, (data ->> 'key')) where kind = 'correlation';

-- Gasto do mês corrente com IA (para o teto global). Só o servidor.
create or replace function public.ai_month_spend()
returns numeric
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(sum(estimated_cost_usd), 0) from public.ai_usage
  where created_at >= date_trunc('month', now() at time zone 'utc') at time zone 'utc';
$$;
revoke execute on function public.ai_month_spend() from public, anon, authenticated;
grant execute on function public.ai_month_spend() to service_role;
