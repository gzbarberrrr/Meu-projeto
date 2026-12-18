-- Para quantas pessoas ela cozinha ao almoço e ao jantar.
-- A lista de compras e as quantidades das receitas multiplicam-se por este número;
-- o plano e as metas dela continuam a ser só dela.
alter table public.profiles
  add column if not exists household_size smallint not null default 1
  check (household_size between 1 and 8);

grant update (household_size) on public.profiles to authenticated;
