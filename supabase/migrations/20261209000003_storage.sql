-- NutriPhase · armazenamento de ficheiros
-- Fotografias das refeições e de progresso: privadas, numa pasta com o id da utilizadora
-- (ex.: meal-photos/<user_id>/2026-12-09-almoco.jpg).
-- Imagens dos conteúdos (receitas, treinos, exercícios): públicas, escritas pela administração.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('meal-photos', 'meal-photos', false, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
  ('progress-photos', 'progress-photos', false, 10485760, array['image/jpeg', 'image/png', 'image/webp']),
  ('content-images', 'content-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/avif'])
on conflict (id) do nothing;

create policy "fotos privadas: ler as próprias" on storage.objects
  for select to authenticated using (
    bucket_id in ('meal-photos', 'progress-photos') and (storage.foldername(name))[1] = (select auth.uid())::text
  );
create policy "fotos privadas: enviar para a própria pasta" on storage.objects
  for insert to authenticated with check (
    bucket_id in ('meal-photos', 'progress-photos') and (storage.foldername(name))[1] = (select auth.uid())::text
  );
create policy "fotos privadas: apagar as próprias" on storage.objects
  for delete to authenticated using (
    bucket_id in ('meal-photos', 'progress-photos') and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "imagens de conteúdos: administração" on storage.objects
  for all to authenticated using (bucket_id = 'content-images' and public.is_admin())
  with check (bucket_id = 'content-images' and public.is_admin());
