-- NutriPhase · dados iniciais
-- Conquistas: catálogo real (no máximo 8, ligadas a hábitos reais).
-- Receitas, exercícios e treinos: EXEMPLOS (is_sample = true, published = false).
--   Servem só para desenvolvimento; não têm imagem nem revisão, por isso a base de dados
--   impede que sejam publicados assim. Nunca aparecem como dados de uma utilizadora.

insert into public.achievements (id, title, description, sort) values
  ('first_week', '{"pt-PT": "Primeira semana completa", "pt-BR": "Primeira semana completa"}',
    '{"pt-PT": "Fizeste o registo diário 7 dias numa semana.", "pt-BR": "Você fez o registro diário 7 dias em uma semana."}', 1),
  ('strength_10', '{"pt-PT": "10 treinos de força", "pt-BR": "10 treinos de força"}',
    '{"pt-PT": "Os teus músculos e os teus ossos agradecem.", "pt-BR": "Seus músculos e seus ossos agradecem."}', 2),
  ('checkins_30', '{"pt-PT": "30 registos diários", "pt-BR": "30 registros diários"}',
    '{"pt-PT": "Um mês a ouvir o teu corpo.", "pt-BR": "Um mês ouvindo o seu corpo."}', 3),
  ('protein_5_days', '{"pt-PT": "Proteína atingida 5 dias seguidos", "pt-BR": "Proteína atingida 5 dias seguidos"}',
    '{"pt-PT": "Cinco dias seguidos com a proteína que o teu corpo precisa.", "pt-BR": "Cinco dias seguidos com a proteína de que o seu corpo precisa."}', 4),
  ('first_doctor_export', '{"pt-PT": "Preparada para a consulta", "pt-BR": "Preparada para a consulta"}',
    '{"pt-PT": "Exportaste os teus registos para levar ao médico.", "pt-BR": "Você exportou os seus registros para levar ao médico."}', 5),
  ('breathing_7', '{"pt-PT": "7 pausas para respirar", "pt-BR": "7 pausas para respirar"}',
    '{"pt-PT": "Sete sessões de respiração e relaxamento.", "pt-BR": "Sete sessões de respiração e relaxamento."}', 6),
  ('walk_week', '{"pt-PT": "Uma semana a caminhar", "pt-BR": "Uma semana caminhando"}',
    '{"pt-PT": "Caminhaste todos os dias durante uma semana.", "pt-BR": "Você caminhou todos os dias durante uma semana."}', 7),
  ('four_weeks', '{"pt-PT": "Quatro semanas contigo", "pt-BR": "Quatro semanas com você"}',
    '{"pt-PT": "Um mês inteiro a cuidar de ti.", "pt-BR": "Um mês inteiro cuidando de você."}', 8)
on conflict (id) do nothing;

-- Conquistas nos novos idiomas (a mesma atualização da migração 20261215000001).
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

insert into public.recipes (slug, title, summary, meal_types, kcal, protein_g, carbs_g, fat_g, fiber_g, calcium_mg,
  prep_minutes, suitable_for, benefits, helps_symptoms, regions, is_sample, published) values
  ('exemplo-iogurte-aveia-frutos-vermelhos',
    '{"pt-PT": "Iogurte grego com aveia e frutos vermelhos", "pt-BR": "Iogurte grego com aveia e frutas vermelhas"}',
    '{"pt-PT": "Pequeno-almoço rico em proteína e cálcio.", "pt-BR": "Café da manhã rico em proteína e cálcio."}',
    array['breakfast']::public.meal_type[], 380, 26, 42, 11, 7, 320, 5,
    array['vegetarian', 'fish_free'], array['high_protein', 'bone_health', 'fiber'], array['belly_weight', 'fatigue'], array['PT', 'BR'], true, false),
  ('exemplo-omelete-espinafres',
    '{"pt-PT": "Omelete de espinafres e queijo fresco", "pt-BR": "Omelete de espinafre e queijo minas frescal"}',
    '{"pt-PT": "Pronta em 10 minutos.", "pt-BR": "Pronta em 10 minutos."}',
    array['breakfast', 'dinner']::public.meal_type[], 340, 27, 6, 22, 3, 280, 10,
    array['vegetarian', 'gluten_free', 'fish_free'], array['high_protein', 'bone_health', 'no_spicy'], array['fatigue'], array['PT', 'BR'], true, false),
  ('exemplo-salmao-grao-legumes',
    '{"pt-PT": "Salmão no forno com grão e legumes", "pt-BR": "Salmão assado com grão-de-bico e legumes"}',
    '{"pt-PT": "Ómega-3, proteína e fibra num só tabuleiro.", "pt-BR": "Ômega-3, proteína e fibra em uma assadeira só."}',
    array['lunch', 'dinner']::public.meal_type[], 560, 38, 40, 24, 10, 120, 30,
    array['gluten_free', 'lactose_free'], array['high_protein', 'fiber'], array['brain_fog', 'joint_pain'], array['PT', 'BR'], true, false),
  ('exemplo-sopa-lentilhas',
    '{"pt-PT": "Sopa de lentilhas e abóbora", "pt-BR": "Sopa de lentilha e abóbora"}',
    '{"pt-PT": "Jantar leve e reconfortante, sem picante.", "pt-BR": "Jantar leve e reconfortante, sem pimenta."}',
    array['dinner']::public.meal_type[], 320, 17, 48, 6, 14, 90, 30,
    array['vegetarian', 'lactose_free', 'gluten_free', 'fish_free'], array['light_dinner_for_sleep', 'fiber', 'no_spicy'], array['insomnia', 'night_sweats', 'hot_flashes'], array['PT', 'BR'], true, false),
  ('exemplo-tofu-edamame-salteado',
    '{"pt-PT": "Salteado de tofu com edamame e arroz integral", "pt-BR": "Tofu salteado com edamame e arroz integral"}',
    '{"pt-PT": "Fonte de fitoestrogénios da soja.", "pt-BR": "Fonte de fitoestrógenos da soja."}',
    array['lunch', 'dinner']::public.meal_type[], 520, 30, 55, 18, 9, 350, 20,
    array['vegetarian', 'lactose_free', 'fish_free'], array['high_protein', 'phytoestrogens', 'bone_health'], array['hot_flashes'], array['PT', 'BR'], true, false),
  ('exemplo-tosta-requeijao-pera',
    '{"pt-PT": "Tosta integral com requeijão e pera", "pt-BR": "Torrada integral com ricota e pera"}',
    '{"pt-PT": "Lanche com proteína para a tarde.", "pt-BR": "Lanche com proteína para a tarde."}',
    array['afternoon_snack', 'morning_snack']::public.meal_type[], 230, 13, 28, 7, 5, 150, 5,
    array['vegetarian', 'fish_free'], array['high_protein', 'fiber', 'no_spicy'], array['fatigue'], array['PT', 'BR'], true, false)
on conflict (slug) do nothing;

insert into public.recipe_ingredients (recipe_id, position, name, quantity, unit, region, supermarket_section)
select r.id, i.position, i.name::jsonb, i.quantity, i.unit, i.region, i.section
from public.recipes r
join (values
  ('exemplo-sopa-lentilhas', 1, '{"pt-PT": "Lentilhas vermelhas", "pt-BR": "Lentilha vermelha"}', 80, 'g', null, 'pantry'),
  ('exemplo-sopa-lentilhas', 2, '{"pt-PT": "Abóbora", "pt-BR": "Abóbora"}', 200, 'g', null, 'produce'),
  ('exemplo-sopa-lentilhas', 3, '{"pt-PT": "Cebola", "pt-BR": "Cebola"}', 1, 'un', null, 'produce'),
  ('exemplo-sopa-lentilhas', 4, '{"pt-PT": "Azeite", "pt-BR": "Azeite"}', 10, 'ml', null, 'pantry'),
  ('exemplo-omelete-espinafres', 1, '{"pt-PT": "Ovos", "pt-BR": "Ovos"}', 3, 'un', null, 'dairy'),
  ('exemplo-omelete-espinafres', 2, '{"pt-PT": "Espinafres", "pt-BR": "Espinafre"}', 60, 'g', null, 'produce'),
  ('exemplo-omelete-espinafres', 3, '{"pt-PT": "Queijo fresco", "pt-BR": "Queijo fresco"}', 50, 'g', 'PT', 'dairy'),
  ('exemplo-omelete-espinafres', 3, '{"pt-PT": "Queijo minas frescal", "pt-BR": "Queijo minas frescal"}', 50, 'g', 'BR', 'dairy')
) as i(slug, position, name, quantity, unit, region, section) on i.slug = r.slug
on conflict do nothing;

insert into public.exercises (slug, name, instructions, easier_version, harder_version, unsuitable_for, is_sample) values
  ('exemplo-agachamento-cadeira',
    '{"pt-PT": "Sentar e levantar da cadeira", "pt-BR": "Sentar e levantar da cadeira"}',
    '{"pt-PT": "Com os pés à largura das ancas, senta-te devagar e levanta-te sem usar as mãos.", "pt-BR": "Com os pés na largura do quadril, sente devagar e levante sem usar as mãos."}',
    '{"pt-PT": "Usa as mãos nos joelhos para ajudar.", "pt-BR": "Use as mãos nos joelhos para ajudar."}',
    '{"pt-PT": "Segura um peso junto ao peito.", "pt-BR": "Segure um peso junto ao peito."}',
    '{}', true),
  ('exemplo-remada-elastico',
    '{"pt-PT": "Remada com elástico", "pt-BR": "Remada com elástico"}',
    '{"pt-PT": "Puxa o elástico até às costelas, juntando as omoplatas.", "pt-BR": "Puxe o elástico até as costelas, juntando as escápulas."}',
    '{"pt-PT": "Usa um elástico mais leve.", "pt-BR": "Use um elástico mais leve."}',
    '{"pt-PT": "Faz uma pausa de 2 segundos no fim.", "pt-BR": "Faça uma pausa de 2 segundos no fim."}',
    '{}', true),
  ('exemplo-ponte-gluteos',
    '{"pt-PT": "Ponte de glúteos", "pt-BR": "Ponte de glúteos"}',
    '{"pt-PT": "Deitada de costas, joelhos dobrados, sobe a anca e desce devagar.", "pt-BR": "Deitada de costas, joelhos dobrados, suba o quadril e desça devagar."}',
    '{"pt-PT": "Sobe só até meio.", "pt-BR": "Suba só até a metade."}',
    '{"pt-PT": "Faz com uma perna de cada vez.", "pt-BR": "Faça com uma perna de cada vez."}',
    '{}', true),
  ('exemplo-respiracao-4-6',
    '{"pt-PT": "Respiração 4-6", "pt-BR": "Respiração 4-6"}',
    '{"pt-PT": "Inspira pelo nariz em 4 tempos e expira pela boca em 6 tempos.", "pt-BR": "Inspire pelo nariz em 4 tempos e expire pela boca em 6 tempos."}',
    null, null, '{}', true)
on conflict (slug) do nothing;

insert into public.workouts (slug, title, description, category, level, duration_minutes, low_energy_friendly, unsuitable_for, is_sample, published) values
  ('exemplo-forca-iniciante-20',
    '{"pt-PT": "Força para começar · 20 min", "pt-BR": "Força para começar · 20 min"}',
    '{"pt-PT": "Três exercícios básicos para o músculo e os ossos, sem saltos.", "pt-BR": "Três exercícios básicos para os músculos e os ossos, sem saltos."}',
    'strength', 'absolute_beginner', 20, false, '{}', true, false),
  ('exemplo-dia-sem-energia-10',
    '{"pt-PT": "Dia sem energia · 10 min", "pt-BR": "Dia sem energia · 10 min"}',
    '{"pt-PT": "Movimento suave para os dias difíceis.", "pt-BR": "Movimento suave para os dias difíceis."}',
    'strength', 'absolute_beginner', 10, true, '{}', true, false),
  ('exemplo-respirar-5',
    '{"pt-PT": "Respirar para acalmar · 5 min", "pt-BR": "Respirar para acalmar · 5 min"}',
    '{"pt-PT": "Para a ansiedade e os afrontamentos.", "pt-BR": "Para a ansiedade e as ondas de calor."}',
    'breathing', 'absolute_beginner', 5, true, '{}', true, false)
on conflict (slug) do nothing;

insert into public.workout_exercises (workout_id, position, exercise_id, sets, reps, seconds, rest_seconds)
select w.id, x.position, e.id, x.sets, x.reps, x.seconds, x.rest
from (values
  ('exemplo-forca-iniciante-20', 1, 'exemplo-agachamento-cadeira', 3, 10, null::smallint, 60),
  ('exemplo-forca-iniciante-20', 2, 'exemplo-remada-elastico', 3, 12, null, 60),
  ('exemplo-forca-iniciante-20', 3, 'exemplo-ponte-gluteos', 3, 12, null, 60),
  ('exemplo-dia-sem-energia-10', 1, 'exemplo-agachamento-cadeira', 2, 8, null, 45),
  ('exemplo-dia-sem-energia-10', 2, 'exemplo-ponte-gluteos', 2, 10, null, 45),
  ('exemplo-respirar-5', 1, 'exemplo-respiracao-4-6', 1, null, 300, 0)
) as x(workout_slug, position, exercise_slug, sets, reps, seconds, rest)
join public.workouts w on w.slug = x.workout_slug
join public.exercises e on e.slug = x.exercise_slug
on conflict do nothing;
