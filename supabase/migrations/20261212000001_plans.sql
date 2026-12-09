-- NutriPhase · Fase 4: motor de planos, Comer e Mexer

-- Sintomas do quiz no perfil (o motor dá prioridade ao sintoma principal).
alter table public.profiles
  add column main_symptom text check (main_symptom in ('hot_flashes', 'night_sweats', 'insomnia', 'brain_fog', 'anxiety', 'irritability',
    'fatigue', 'joint_pain', 'belly_weight', 'bloating', 'low_libido', 'dryness')),
  add column symptoms text[] not null default '{}' check (symptoms <@ array['hot_flashes', 'night_sweats', 'insomnia', 'brain_fog', 'anxiety',
    'irritability', 'fatigue', 'joint_pain', 'belly_weight', 'bloating', 'low_libido', 'dryness']);
grant update (main_symptom, symptoms) on public.profiles to authenticated;

-- Receitas: porções simples ("1 palma de proteína…") e passos por idioma; vocabulário de sintomas validado.
alter table public.recipes
  add column portions jsonb,
  add constraint recipes_helps_symptoms_check check (helps_symptoms <@ array['hot_flashes', 'night_sweats', 'insomnia', 'brain_fog', 'anxiety',
    'irritability', 'fatigue', 'joint_pain', 'belly_weight', 'bloating', 'low_libido', 'dryness']);

-- Um treino só pode ser publicado se todos os exercícios tiverem vídeo ou imagem própria.
create or replace function public.check_workout_media()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.published and exists (
    select 1 from public.workout_exercises we
    join public.exercises e on e.id = we.exercise_id
    where we.workout_id = new.id and e.video_url is null and e.image_url is null
  ) then
    raise exception 'Treino sem vídeo ou imagem em todos os exercícios: não pode ser publicado';
  end if;
  if new.published and not exists (select 1 from public.workout_exercises we where we.workout_id = new.id) then
    raise exception 'Treino sem exercícios: não pode ser publicado';
  end if;
  return new;
end;
$$;
create trigger workouts_media_before_publish before insert or update of published on public.workouts
  for each row execute function public.check_workout_media();

-- Consultas do plano por dia.
create index meal_plans_user_day_idx on public.meal_plans (user_id, day);
create index workout_plans_user_day_idx on public.workout_plans (user_id, day);
