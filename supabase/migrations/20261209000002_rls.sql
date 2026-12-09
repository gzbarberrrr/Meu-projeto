-- NutriPhase · Row Level Security
-- Princípio: cada utilizadora só vê e altera os seus próprios dados.
-- O que é calculado pelo servidor (metas, planos, relatórios, subscrições, custos de IA)
-- só é escrito com a chave de serviço, que ignora a RLS.
-- O teste tests/unit/database.test.ts falha se alguma tabela do esquema public ficar sem RLS.

alter table public.profiles enable row level security;
alter table public.consents enable row level security;
alter table public.daily_targets enable row level security;
alter table public.weight_logs enable row level security;
alter table public.checkins enable row level security;
alter table public.recipes enable row level security;
alter table public.recipe_ingredients enable row level security;
alter table public.workouts enable row level security;
alter table public.exercises enable row level security;
alter table public.workout_exercises enable row level security;
alter table public.meal_plans enable row level security;
alter table public.workout_plans enable row level security;
alter table public.meal_logs enable row level security;
alter table public.insights enable row level security;
alter table public.achievements enable row level security;
alter table public.user_achievements enable row level security;
alter table public.subscriptions enable row level security;
alter table public.quiz_sessions enable row level security;
alter table public.referrals enable row level security;
alter table public.ai_conversations enable row level security;
alter table public.ai_messages enable row level security;
alter table public.ai_usage enable row level security;

-- ---------------------------------------------------------------------------
-- Perfil: ler e atualizar o próprio. A criação é feita pelo gatilho handle_new_user.
-- ---------------------------------------------------------------------------
create policy "perfil: ler o próprio" on public.profiles
  for select to authenticated using (id = (select auth.uid()) or public.is_admin());
create policy "perfil: atualizar o próprio" on public.profiles
  for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- O identificador anónimo e a marca de onboarding não são editáveis pelo browser.
revoke update on public.profiles from authenticated, anon;
grant update (name, birth_date, country, locale, timezone, phase, hrt, goal, height_cm, limitations, restrictions,
  foods_to_avoid, cooking_time, activity_level, strength_experience, hide_calories, ai_enabled)
  on public.profiles to authenticated;

-- ---------------------------------------------------------------------------
-- Consentimentos: só acrescentar (nunca alterar nem apagar o histórico).
-- ---------------------------------------------------------------------------
create policy "consentimentos: ler os próprios" on public.consents
  for select to authenticated using (user_id = (select auth.uid()));
create policy "consentimentos: registar os próprios" on public.consents
  for insert to authenticated with check (user_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- Dados da utilizadora com leitura e escrita completas.
-- ---------------------------------------------------------------------------
create policy "peso: gerir os próprios" on public.weight_logs
  for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "registo diário: gerir os próprios" on public.checkins
  for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "refeições registadas: gerir as próprias" on public.meal_logs
  for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "conversas: gerir as próprias" on public.ai_conversations
  for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- Calculado pelo servidor: a utilizadora só lê.
-- ---------------------------------------------------------------------------
create policy "metas: ler as próprias" on public.daily_targets
  for select to authenticated using (user_id = (select auth.uid()));
create policy "ligações descobertas: ler as próprias" on public.insights
  for select to authenticated using (user_id = (select auth.uid()));
create policy "conquistas: ler as próprias" on public.user_achievements
  for select to authenticated using (user_id = (select auth.uid()));
create policy "subscrição: ler a própria" on public.subscriptions
  for select to authenticated using (user_id = (select auth.uid()) or public.is_admin());

-- Planos: ler os próprios e marcar como feito (só essas colunas).
create policy "plano alimentar: ler o próprio" on public.meal_plans
  for select to authenticated using (user_id = (select auth.uid()));
create policy "plano alimentar: marcar feito" on public.meal_plans
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke update on public.meal_plans from authenticated, anon;
grant update (done, done_at) on public.meal_plans to authenticated;

create policy "plano de treino: ler o próprio" on public.workout_plans
  for select to authenticated using (user_id = (select auth.uid()));
create policy "plano de treino: marcar feito" on public.workout_plans
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke update on public.workout_plans from authenticated, anon;
grant update (done, actual_minutes) on public.workout_plans to authenticated;

-- Mensagens do assistente: escritas pelo servidor; ela lê, apaga e dá 👍/👎.
create policy "mensagens: ler as das próprias conversas" on public.ai_messages
  for select to authenticated using (
    exists (select 1 from public.ai_conversations c where c.id = conversation_id and c.user_id = (select auth.uid()))
  );
create policy "mensagens: dar opinião" on public.ai_messages
  for update to authenticated using (
    exists (select 1 from public.ai_conversations c where c.id = conversation_id and c.user_id = (select auth.uid()))
  );
create policy "mensagens: apagar as das próprias conversas" on public.ai_messages
  for delete to authenticated using (
    exists (select 1 from public.ai_conversations c where c.id = conversation_id and c.user_id = (select auth.uid()))
  );
revoke update on public.ai_messages from authenticated, anon;
grant update (feedback) on public.ai_messages to authenticated;

-- Indicações: ver as que envolvem a utilizadora e criar o próprio código.
create policy "indicações: ver as próprias" on public.referrals
  for select to authenticated using (referrer_id = (select auth.uid()) or referred_id = (select auth.uid()));
create policy "indicações: criar o próprio código" on public.referrals
  for insert to authenticated with check (referrer_id = (select auth.uid()) and referred_id is null and status = 'pending');

-- ---------------------------------------------------------------------------
-- Conteúdos: publicados são públicos (a landing page mostra um dia de exemplo);
-- só a administração vê rascunhos e escreve.
-- ---------------------------------------------------------------------------
create policy "receitas: ler publicadas" on public.recipes
  for select to anon, authenticated using (published or public.is_admin());
create policy "receitas: administração" on public.recipes
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "ingredientes: ler de receitas publicadas" on public.recipe_ingredients
  for select to anon, authenticated using (
    exists (select 1 from public.recipes r where r.id = recipe_id and (r.published or public.is_admin()))
  );
create policy "ingredientes: administração" on public.recipe_ingredients
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "treinos: ler publicados" on public.workouts
  for select to anon, authenticated using (published or public.is_admin());
create policy "treinos: administração" on public.workouts
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "exercícios: ler" on public.exercises
  for select to anon, authenticated using (true);
create policy "exercícios: administração" on public.exercises
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "exercícios do treino: ler de treinos publicados" on public.workout_exercises
  for select to anon, authenticated using (
    exists (select 1 from public.workouts w where w.id = workout_id and (w.published or public.is_admin()))
  );
create policy "exercícios do treino: administração" on public.workout_exercises
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "conquistas: catálogo" on public.achievements
  for select to anon, authenticated using (true);

-- ---------------------------------------------------------------------------
-- Só servidor / administração: quiz anónimo e custos de IA.
-- (Sem políticas para anon/authenticated = sem acesso pelo browser.)
-- ---------------------------------------------------------------------------
create policy "quiz: administração lê" on public.quiz_sessions
  for select to authenticated using (public.is_admin());
create policy "custos de IA: administração lê" on public.ai_usage
  for select to authenticated using (public.is_admin());

-- Funções que não devem ser chamadas diretamente pelo browser.
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.has_active_subscription() from public, anon;
