-- Mais idiomas: inglês, francês, italiano e espanhol, além dos dois portugueses.

alter table public.profiles drop constraint if exists profiles_locale_check;
alter table public.profiles add constraint profiles_locale_check
  check (locale in ('pt-PT', 'pt-BR', 'en', 'fr', 'it', 'es'));

alter table public.quiz_sessions drop constraint if exists quiz_sessions_locale_check;
alter table public.quiz_sessions add constraint quiz_sessions_locale_check
  check (locale in ('pt-PT', 'pt-BR', 'en', 'fr', 'it', 'es'));

-- O perfil nasce no idioma em que a conta foi criada (o país é só um valor inicial).
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  birth text := meta ->> 'birth_date';
  loc text := case when meta ->> 'locale' in ('pt-PT', 'pt-BR', 'en', 'fr', 'it', 'es') then meta ->> 'locale' else 'pt-PT' end;
begin
  insert into public.profiles (id, name, birth_date, locale, country)
  values (
    new.id,
    nullif(left(trim(meta ->> 'name'), 60), ''),
    case when birth ~ '^\d{4}-\d{2}-\d{2}$' then birth::date end,
    loc,
    case loc when 'pt-BR' then 'BR' when 'en' then 'GB' when 'fr' then 'FR' when 'it' then 'IT' when 'es' then 'ES' else 'PT' end
  );
  if meta ? 'terms_version' then
    insert into public.consents (user_id, kind, version, granted)
    values (new.id, 'terms', meta ->> 'terms_version', true);
  end if;
  return new;
end;
$$;

-- Conquistas nos novos idiomas.
update public.achievements a set
  title = a.title || t.title,
  description = a.description || t.description
from (values
  ('first_week',
    '{"en": "First full week", "fr": "Première semaine complète", "it": "Prima settimana completa", "es": "Primera semana completa"}'::jsonb,
    '{"en": "You did your daily check-in 7 days in one week.", "fr": "Vous avez fait votre suivi 7 jours dans la semaine.", "it": "Hai fatto la registrazione giornaliera 7 giorni in una settimana.", "es": "Has hecho el registro diario 7 días en una semana."}'::jsonb),
  ('strength_10',
    '{"en": "10 strength workouts", "fr": "10 séances de renforcement", "it": "10 allenamenti di forza", "es": "10 entrenamientos de fuerza"}'::jsonb,
    '{"en": "Your muscles and bones thank you.", "fr": "Vos muscles et vos os vous remercient.", "it": "I tuoi muscoli e le tue ossa ti ringraziano.", "es": "Tus músculos y tus huesos te lo agradecen."}'::jsonb),
  ('checkins_30',
    '{"en": "30 daily check-ins", "fr": "30 suivis quotidiens", "it": "30 registrazioni giornaliere", "es": "30 registros diarios"}'::jsonb,
    '{"en": "A month of listening to your body.", "fr": "Un mois à l''écoute de votre corps.", "it": "Un mese ad ascoltare il tuo corpo.", "es": "Un mes escuchando a tu cuerpo."}'::jsonb),
  ('protein_5_days',
    '{"en": "Protein goal 5 days in a row", "fr": "Objectif protéines 5 jours de suite", "it": "Proteine raggiunte 5 giorni di fila", "es": "Proteína alcanzada 5 días seguidos"}'::jsonb,
    '{"en": "Five days in a row with the protein your body needs.", "fr": "Cinq jours de suite avec les protéines dont votre corps a besoin.", "it": "Cinque giorni di fila con le proteine di cui il tuo corpo ha bisogno.", "es": "Cinco días seguidos con la proteína que tu cuerpo necesita."}'::jsonb),
  ('first_doctor_export',
    '{"en": "Ready for your appointment", "fr": "Prête pour la consultation", "it": "Pronta per la visita", "es": "Preparada para la consulta"}'::jsonb,
    '{"en": "You exported your records to take to your doctor.", "fr": "Vous avez exporté votre suivi pour le montrer à votre médecin.", "it": "Hai esportato le tue registrazioni da portare al medico.", "es": "Has exportado tus registros para llevarlos al médico."}'::jsonb),
  ('breathing_7',
    '{"en": "7 breathing breaks", "fr": "7 pauses respiration", "it": "7 pause per respirare", "es": "7 pausas para respirar"}'::jsonb,
    '{"en": "Seven breathing and relaxation sessions.", "fr": "Sept séances de respiration et de détente.", "it": "Sette sessioni di respirazione e rilassamento.", "es": "Siete sesiones de respiración y relajación."}'::jsonb),
  ('walk_week',
    '{"en": "A week of walking", "fr": "Une semaine de marche", "it": "Una settimana di camminate", "es": "Una semana caminando"}'::jsonb,
    '{"en": "You walked every day for a week.", "fr": "Vous avez marché tous les jours pendant une semaine.", "it": "Hai camminato ogni giorno per una settimana.", "es": "Has caminado todos los días durante una semana."}'::jsonb),
  ('four_weeks',
    '{"en": "Four weeks together", "fr": "Quatre semaines ensemble", "it": "Quattro settimane insieme", "es": "Cuatro semanas contigo"}'::jsonb,
    '{"en": "A whole month of looking after yourself.", "fr": "Un mois entier à prendre soin de vous.", "it": "Un mese intero a prenderti cura di te.", "es": "Un mes entero cuidándote."}'::jsonb)
) as t(id, title, description)
where a.id = t.id;

-- Países que se podem escolher no perfil.
alter table public.profiles drop constraint if exists profiles_country_check;
alter table public.profiles add constraint profiles_country_check
  check (country in ('PT', 'BR', 'GB', 'FR', 'IT', 'ES') or country is null);
