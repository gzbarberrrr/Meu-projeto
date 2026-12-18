"""
Receitas da biblioteca NutriPhase (quantidades para 1 pessoa).
Os valores nutricionais NÃO estão aqui: são calculados a partir dos ingredientes (ver alimentos.py).
Passos escritos em pt-PT; a versão pt-BR é feita em gerar.py e revista nos testes.

R(slug, título, refeições, minutos, ingredientes, passos, br=título pt-BR se for diferente da conversão automática)
Ingredientes: (alimento, gramas) | (alimento, n, "un") | (tempero,) para "q.b.".
Refeições: B pequeno-almoço · MS lanche da manhã · L almoço · AS lanche da tarde · D jantar
"""

RECIPES = []


def R(slug, title, meals, minutes, ingredients, steps, br=None):
    RECIPES.append(dict(slug=slug, title=title, meals=meals.split(), minutes=minutes, ingredients=ingredients, steps=steps, br=br))


Q = lambda k: (k,)  # noqa: E731  (q.b.)

# ---------------------------------------------------------------------------
# Pequenos-almoços
# ---------------------------------------------------------------------------
R("papas-de-aveia-com-maca-e-canela", "Papas de aveia com maçã e canela", "B", 10,
  [("aveia", 40), ("leite", 200), ("maca", 120), ("iog_grego", 120), ("nozes", 10), Q("canela")],
  ["Leva a aveia ao lume com o leite e mexe durante 5 minutos, até engrossar.",
   "Corta a maçã em cubos pequenos e junta-a às papas no último minuto.",
   "Serve com o iogurte grego por cima, as nozes partidas e canela a gosto."],
  br="Mingau de aveia com maçã e canela")
R("aveia-de-vespera-com-frutos-vermelhos", "Aveia de véspera com frutos vermelhos e chia", "B", 5,
  [("aveia", 40), ("iog_grego", 170), ("leite", 100), ("chia", 10), ("frutos_verm", 100)],
  ["Mistura a aveia, o iogurte, o leite e a chia num frasco.",
   "Guarda no frigorífico durante a noite.",
   "De manhã, junta os frutos vermelhos e come fresco."])
R("iogurte-grego-com-aveia-tostada-e-kiwi", "Iogurte grego com aveia tostada e kiwi", "B", 8,
  [("iog_grego", 200), ("aveia", 30), ("amendoas", 12), ("kiwi", 140), ("mel", 5)],
  ["Tosta a aveia e as amêndoas picadas numa frigideira sem gordura, durante 3 minutos.",
   "Corta o kiwi em rodelas.",
   "Numa taça, põe o iogurte, a aveia tostada, o kiwi e um fio de mel."])
R("omelete-de-espinafres-com-queijo-fresco", "Omelete de espinafres com queijo fresco e pão integral", "B D", 10,
  [("ovo", 2, "un"), ("espinafres", 60), ("q_fresco", 60), ("pao_int", 40), ("azeite", 4), Q("sal_pimenta")],
  ["Bate os ovos com sal e pimenta.",
   "Salteia os espinafres em azeite durante 1 minuto e junta os ovos batidos.",
   "Quando a omelete estiver quase firme, junta o queijo fresco em pedaços e dobra-a.",
   "Serve com o pão integral."])
R("tosta-de-abacate-e-ovo", "Tosta integral com abacate e ovo cozido", "B", 12,
  [("pao_int", 60), ("abacate", 40), ("ovo", 2, "un"), ("tomate_cherry", 60), ("limao", 5), Q("sal_pimenta")],
  ["Coze os ovos durante 9 minutos e passa-os por água fria.",
   "Esmaga o abacate com umas gotas de limão, sal e pimenta.",
   "Tosta o pão, barra com o abacate e cobre com os ovos às rodelas e o tomate-cereja."])
R("panquecas-de-aveia-e-banana", "Panquecas de aveia e banana com iogurte", "B", 15,
  [("aveia", 35), ("banana", 80), ("ovo", 1, "un"), ("leite", 50), ("iog_grego", 120), ("frutos_verm", 60), Q("canela")],
  ["Tritura a aveia, a banana, o ovo, o leite e a canela até ficar uma massa lisa.",
   "Coze pequenas panquecas numa frigideira antiaderente, 2 minutos de cada lado.",
   "Serve com o iogurte grego e os frutos vermelhos."])
R("batido-de-morango-e-aveia", "Batido de morango, aveia e iogurte", "B MS", 5,
  [("morangos", 150), ("iog_grego", 170), ("aveia", 25), ("leite", 150), ("linhaca", 8)],
  ["Põe todos os ingredientes no copo da varinha mágica.",
   "Tritura até ficar cremoso e bebe logo."],
  br="Vitamina de morango, aveia e iogurte")
R("pao-de-centeio-com-requeijao-e-pera", "Pão de centeio com requeijão, pera e nozes", "B", 5,
  [("pao_centeio", 60), ("requeijao", 100), ("pera", 120), ("nozes", 10), ("mel", 5)],
  ["Barra o pão de centeio com o requeijão.",
   "Cobre com a pera às fatias finas e as nozes partidas.",
   "Termina com um fio de mel."],
  br="Pão de centeio com ricota, pera e nozes")
R("ovos-mexidos-com-cogumelos", "Ovos mexidos com cogumelos e tosta integral", "B", 10,
  [("ovo", 2, "un"), ("cogumelos", 100), ("q_fresco", 40), ("pao_int", 50), ("azeite", 4), Q("ervas"), Q("sal_pimenta")],
  ["Salteia os cogumelos laminados em azeite durante 4 minutos.",
   "Junta os ovos batidos com o queijo fresco e mexe em lume brando até ficarem cremosos.",
   "Tempera com ervas e serve com a tosta."])
R("taca-de-cottage-com-ananas", "Taça de queijo cottage com ananás e sementes de abóbora", "B AS", 5,
  [("cottage", 200), ("ananas", 120), ("abobora_sem", 12), ("aveia", 20)],
  ["Põe o queijo cottage numa taça.",
   "Junta o ananás em cubos, a aveia e as sementes de abóbora."],
  br="Tigela de cottage com abacaxi e sementes de abóbora")
R("papas-de-aveia-de-cacau-e-banana", "Papas de aveia de cacau e banana", "B", 10,
  [("aveia", 40), ("beb_soja", 250), ("cacau", 8), ("banana", 80), ("manteiga_amendoim", 12), ("iog_soja", 125)],
  ["Leva a aveia ao lume com a bebida de soja e o cacau, mexendo durante 5 minutos.",
   "Serve com a banana às rodelas, o iogurte de soja e a manteiga de amendoim por cima."],
  br="Mingau de aveia com cacau e banana")
R("tofu-mexido-com-tomate", "Tofu mexido com tomate e pão de centeio", "B", 12,
  [("tofu", 150), ("tomate", 120), ("cebola", 30), ("pao_centeio", 50), ("azeite", 5), Q("curcuma"), Q("sal_pimenta")],
  ["Aloura a cebola picada em azeite.",
   "Junta o tofu esfarelado, a curcuma e o tomate em cubos e cozinha durante 5 minutos.",
   "Tempera e serve com o pão de centeio."])
R("iogurte-com-manga-e-linhaca", "Iogurte grego com manga, linhaça e amêndoas", "B", 5,
  [("iog_grego", 200), ("manga", 120), ("linhaca", 10), ("amendoas", 12), ("aveia", 20)],
  ["Corta a manga em cubos.",
   "Numa taça, junta o iogurte, a manga, a aveia, a linhaça e as amêndoas picadas."])
R("tosta-de-sardinha-e-tomate", "Tosta integral de sardinha, tomate e rúcula", "B L", 8,
  [("pao_int", 60), ("sardinha", 60), ("tomate", 80), ("rucula", 20), ("limao", 5), Q("sal_pimenta")],
  ["Tosta o pão.",
   "Esmaga as sardinhas com umas gotas de limão e pimenta.",
   "Barra o pão, cobre com tomate às rodelas e a rúcula."])
R("crepe-de-aveia-com-queijo-e-espinafres", "Crepe de aveia com queijo fresco e espinafres", "B", 12,
  [("aveia", 30), ("ovo", 2, "un"), ("leite", 60), ("espinafres", 50), ("q_fresco", 60), Q("sal_pimenta")],
  ["Tritura a aveia, os ovos e o leite.",
   "Coze o crepe numa frigideira antiaderente, 2 minutos de cada lado.",
   "Recheia com os espinafres salteados e o queijo fresco, e dobra."])
R("kefir-com-aveia-e-frutos-vermelhos", "Kefir com aveia, frutos vermelhos e nozes", "B", 5,
  [("kefir", 250), ("aveia", 35), ("frutos_verm", 100), ("nozes", 12), ("chia", 8)],
  ["Numa taça, mistura o kefir com a aveia e a chia e deixa repousar 5 minutos.",
   "Junta os frutos vermelhos e as nozes partidas."])
R("tapioca-com-ovo-e-queijo", "Tapioca com ovo mexido e queijo fresco", "B", 10,
  [("tapioca", 40), ("ovo", 2, "un"), ("q_fresco", 50), ("tomate", 60), Q("sal_pimenta")],
  ["Espalha a goma de tapioca numa frigideira quente e deixa formar um disco, 2 minutos de cada lado.",
   "Mexe os ovos com sal e pimenta.",
   "Recheia a tapioca com os ovos, o queijo fresco e o tomate."])
R("papas-de-aveia-com-pera-e-gengibre", "Papas de aveia com pera, gengibre e iogurte", "B", 10,
  [("aveia", 40), ("leite", 200), ("pera", 120), ("iog_grego", 120), ("amendoas", 10), Q("gengibre")],
  ["Leva a aveia ao lume com o leite e um pouco de gengibre ralado, mexendo 5 minutos.",
   "Junta a pera em cubos e deixa aquecer 1 minuto.",
   "Serve com o iogurte e as amêndoas laminadas."],
  br="Mingau de aveia com pera, gengibre e iogurte")
R("broa-com-ovo-e-tomate", "Broa de milho com ovo, tomate e orégãos", "B", 10,
  [("broa", 50), ("ovo", 2, "un"), ("tomate", 100), ("q_fresco", 40), ("azeite", 4), Q("ervas")],
  ["Faz os ovos estrelados em pouco azeite.",
   "Serve sobre a broa com o tomate às rodelas, o queijo fresco e os orégãos."])
R("batido-verde-de-espinafres-e-banana", "Batido verde de espinafres, banana e kefir", "B MS", 5,
  [("espinafres", 40), ("banana", 100), ("kefir", 250), ("aveia", 20), ("linhaca", 8)],
  ["Tritura tudo até ficar cremoso.",
   "Bebe logo, bem fresco."],
  br="Vitamina verde de espinafre, banana e kefir")
R("taca-de-iogurte-de-soja-e-fruta", "Taça de iogurte de soja com kiwi, aveia e sementes", "B", 5,
  [("iog_soja", 250), ("kiwi", 120), ("aveia", 30), ("abobora_sem", 12), ("linhaca", 8)],
  ["Numa taça, junta o iogurte de soja, a aveia, o kiwi em cubos e as sementes."],
  br="Tigela de iogurte de soja com kiwi, aveia e sementes")
R("pao-com-humus-e-ovo", "Pão integral com húmus, ovo cozido e pepino", "B", 12,
  [("pao_int", 60), ("humus", 40), ("ovo", 2, "un"), ("pepino", 60), Q("sal_pimenta")],
  ["Coze os ovos durante 9 minutos.",
   "Barra o pão com o húmus e cobre com o pepino e os ovos às rodelas."])
R("aveia-cozida-com-figos-e-amendoas", "Papas de aveia com figos secos e amêndoas", "B", 10,
  [("aveia", 40), ("leite", 220), ("figo_seco", 25), ("amendoas", 12), ("iog_grego", 100), Q("canela")],
  ["Leva a aveia ao lume com o leite e a canela, mexendo durante 5 minutos.",
   "Junta os figos picados e serve com o iogurte e as amêndoas."],
  br="Mingau de aveia com figos secos e amêndoas")
R("omelete-de-legumes-com-queijo", "Omelete de legumes com queijo e tosta", "B", 12,
  [("ovo", 2, "un"), ("pimento", 50), ("curgete", 60), ("q_mozz", 30), ("pao_int", 40), ("azeite", 4), Q("sal_pimenta")],
  ["Salteia o pimento e a curgete em cubos pequenos durante 4 minutos.",
   "Junta os ovos batidos e a mozarela e deixa firmar em lume brando.",
   "Serve com a tosta."])
R("queques-de-ovo-e-espinafres", "Queques de ovo, espinafres e queijo", "B MS", 25,
  [("ovo", 2, "un"), ("espinafres", 50), ("q_feta", 20), ("tomate_cherry", 50), ("pao_int", 40)],
  ["Aquece o forno a 180 ºC.",
   "Bate os ovos, junta os espinafres picados, o tomate em quartos e o feta esfarelado.",
   "Distribui por formas de silicone e leva ao forno durante 18 minutos.",
   "Serve com o pão. Guardam-se 3 dias no frigorífico."],
  br="Muffins de ovo, espinafre e queijo")
R("requeijao-com-frutos-vermelhos-e-aveia", "Requeijão com frutos vermelhos e aveia tostada", "B AS", 5,
  [("requeijao", 150), ("frutos_verm", 100), ("aveia", 25), ("mel", 5)],
  ["Tosta a aveia numa frigideira sem gordura.",
   "Serve o requeijão com os frutos vermelhos, a aveia e um fio de mel."],
  br="Ricota com frutas vermelhas e aveia tostada")

# ---------------------------------------------------------------------------
# Almoços e jantares
# ---------------------------------------------------------------------------
R("salmao-no-forno-com-grao-e-legumes", "Salmão no forno com grão e legumes", "L D", 30,
  [("salmao", 130), ("grao", 100), ("curgete", 100), ("pimento", 80), ("cebola", 40), ("azeite", 5), ("limao", 10), Q("ervas"), Q("sal_pimenta")],
  ["Aquece o forno a 200 ºC.",
   "Num tabuleiro, junta o grão escorrido, a curgete, o pimento e a cebola em pedaços, com o azeite, sal e pimenta.",
   "Põe o salmão por cima, rega com limão e leva ao forno durante 20 minutos.",
   "Serve com ervas frescas."])
R("frango-assado-com-batata-doce-e-brocolos", "Frango assado com batata-doce e brócolos", "L D", 35,
  [("frango", 150), ("bat_doce", 150), ("brocolos", 150), ("azeite", 8), ("alho", 5), Q("pimentao_doce"), Q("sal_pimenta")],
  ["Aquece o forno a 200 ºC.",
   "Corta a batata-doce em gomos e tempera com metade do azeite, alho e pimentão-doce.",
   "Junta o frango temperado ao tabuleiro e leva ao forno durante 25 minutos.",
   "Nos últimos 10 minutos, junta os brócolos com o resto do azeite."])
R("bacalhau-com-grao-e-espinafres", "Bacalhau com grão, espinafres e ovo", "L", 25,
  [("bacalhau", 140), ("grao", 120), ("espinafres", 100), ("ovo", 1, "un"), ("cebola", 40), ("alho", 5), ("azeite", 8)],
  ["Coze o ovo durante 9 minutos.",
   "Coze o bacalhau em água a ferver durante 8 minutos e desfaz em lascas.",
   "Aloura a cebola e o alho no azeite, junta o grão e os espinafres e deixa murchar.",
   "Envolve o bacalhau e serve com o ovo às rodelas."])
R("pescada-com-legumes-a-vapor", "Pescada a vapor com batata e feijão-verde", "L D", 25,
  [("pescada", 170), ("batata", 150), ("feijao_verde", 150), ("azeite", 8), ("limao", 10), Q("ervas"), Q("sal_pimenta")],
  ["Coze a batata em água durante 15 minutos.",
   "Coze a pescada e o feijão-verde a vapor durante 10 minutos.",
   "Serve com um fio de azeite, limão e ervas."])
R("caril-suave-de-grao-e-espinafres", "Caril suave de grão, espinafres e tofu com arroz integral", "L", 30,
  [("grao", 120), ("tofu", 120), ("espinafres", 80), ("tomate_lata", 150), ("cebola", 40), ("arroz_int", 45), ("azeite", 5), ("caril", 3)],
  ["Coze o arroz integral.",
   "Aloura a cebola no azeite, junta o caril e o tomate pelado e deixa apurar 5 minutos.",
   "Junta o grão e o tofu em cubos e cozinha mais 8 minutos.",
   "Junta os espinafres no fim e serve com o arroz."],
  br="Curry suave de grão-de-bico, espinafre e tofu com arroz integral")
R("bifes-de-peru-com-cogumelos-e-arroz", "Bifes de peru com cogumelos e arroz integral", "L D", 25,
  [("peru", 150), ("cogumelos", 150), ("arroz_int", 50), ("cebola", 30), ("azeite", 6), ("alho", 5), Q("ervas"), Q("sal_pimenta")],
  ["Coze o arroz integral.",
   "Grelha os bifes de peru temperados com alho, sal e pimenta, 3 minutos de cada lado.",
   "Na mesma frigideira, salteia a cebola e os cogumelos no azeite.",
   "Serve os bifes com os cogumelos e o arroz."])
R("salada-de-atum-grao-e-ovo", "Salada de atum, grão e ovo", "L", 15,
  [("atum", 80), ("grao", 120), ("ovo", 1, "un"), ("tomate", 100), ("pepino", 80), ("alface", 40), ("azeite", 8), Q("vinagre"), Q("ervas")],
  ["Coze o ovo durante 9 minutos.",
   "Numa taça grande, junta as folhas, o tomate, o pepino, o grão e o atum escorrido.",
   "Tempera com azeite, vinagre e ervas e serve com o ovo às rodelas."])
R("massa-integral-com-atum-e-tomate", "Massa integral com atum, tomate e espinafres", "L", 20,
  [("massa_int", 60), ("atum", 90), ("tomate_lata", 150), ("espinafres", 60), ("cebola", 30), ("azeite", 6), Q("ervas")],
  ["Coze a massa em água a ferver.",
   "Aloura a cebola no azeite, junta o tomate pelado e deixa apurar 5 minutos.",
   "Junta os espinafres e o atum e envolve com a massa escorrida."],
  br="Macarrão integral com atum, tomate e espinafre")
R("almondegas-de-peru-com-esparguete-de-curgete", "Almôndegas de peru em molho de tomate com curgete", "L D", 35,
  [("peru_picado", 140), ("tomate_lata", 200), ("curgete", 200), ("cebola", 30), ("aveia", 15), ("azeite", 5), Q("ervas"), Q("sal_pimenta")],
  ["Mistura a carne com a aveia, ervas, sal e pimenta e faz pequenas almôndegas.",
   "Aloura a cebola no azeite, junta o tomate pelado e as almôndegas e deixa cozinhar tapado 15 minutos.",
   "Corta a curgete em tiras finas e salteia 2 minutos.",
   "Serve as almôndegas sobre a curgete."],
  br="Almôndegas de peru ao molho de tomate com abobrinha")
R("tofu-salteado-com-edamame-e-arroz", "Salteado de tofu com edamame e arroz integral", "L D", 20,
  [("tofu", 150), ("edamame", 80), ("brocolos", 100), ("cenoura", 60), ("arroz_int", 45), ("molho_soja", 10), ("sesamo", 5), ("azeite", 5), Q("gengibre")],
  ["Coze o arroz integral.",
   "Salteia o tofu em cubos no azeite até alourar.",
   "Junta a cenoura, os brócolos, o edamame e o gengibre e salteia 5 minutos.",
   "Tempera com o molho de soja e serve com o arroz e o sésamo."])
R("lombo-de-porco-com-feijao-verde-e-batata", "Lombo de porco grelhado com feijão-verde e batata", "L", 30,
  [("porco", 140), ("batata", 150), ("feijao_verde", 150), ("azeite", 6), ("alho", 5), Q("louro"), Q("sal_pimenta")],
  ["Tempera o lombo com alho, louro, sal e pimenta.",
   "Coze a batata e o feijão-verde.",
   "Grelha o lombo 4 minutos de cada lado e serve com os legumes e um fio de azeite."])
R("chili-de-feijao-e-novilho", "Chili suave de feijão e novilho com arroz", "L", 35,
  [("vaca_picada", 110), ("feijao_enc", 120), ("tomate_lata", 150), ("pimento", 60), ("cebola", 40), ("arroz_int", 40), ("azeite", 5), Q("cominhos"), Q("pimentao_doce")],
  ["Coze o arroz integral.",
   "Aloura a cebola e o pimento no azeite, junta a carne e deixa alourar.",
   "Junta os cominhos, o pimentão-doce, o tomate e o feijão e deixa apurar 20 minutos.",
   "Serve com o arroz."],
  br="Chili suave de feijão e carne com arroz")
R("frango-com-quinoa-e-legumes-assados", "Frango com quinoa e legumes assados", "L", 35,
  [("frango", 140), ("quinoa", 50), ("beringela", 100), ("pimento", 80), ("cebola", 40), ("azeite", 8), Q("ervas"), Q("sal_pimenta")],
  ["Aquece o forno a 200 ºC e assa a beringela, o pimento e a cebola com azeite durante 25 minutos.",
   "Coze a quinoa durante 12 minutos.",
   "Grelha o frango e serve com a quinoa e os legumes."])
R("caldeirada-leve-de-peixe", "Caldeirada leve de pescada e camarão", "L D", 35,
  [("pescada", 130), ("camarao", 60), ("batata", 120), ("tomate", 120), ("pimento", 60), ("cebola", 50), ("azeite", 6), Q("louro"), Q("ervas")],
  ["Num tacho, faz camadas de cebola, tomate, pimento e batata às rodelas, com louro e azeite.",
   "Junta meio copo de água, tapa e deixa cozinhar 15 minutos.",
   "Junta a pescada e o camarão e cozinha mais 10 minutos.",
   "Serve com ervas frescas."])
R("sardinhas-com-salada-de-tomate-e-batata", "Sardinhas com batata cozida e salada de tomate", "L", 20,
  [("sardinha", 100), ("batata", 150), ("tomate", 150), ("cebola", 20), ("pimento", 50), ("azeite", 4), Q("vinagre")],
  ["Coze a batata com pele durante 15 minutos.",
   "Faz uma salada de tomate, pimento e cebola, com azeite e vinagre.",
   "Serve as sardinhas com a batata e a salada."])
R("hamburguer-de-grao-com-salada", "Hambúrgueres de grão com salada e iogurte", "L D", 30,
  [("grao", 150), ("ovo", 1, "un"), ("aveia", 25), ("cebola", 30), ("alface", 50), ("tomate", 100), ("iog_grego", 100), ("azeite", 5), Q("cominhos"), Q("ervas")],
  ["Esmaga o grão e mistura com o ovo, a aveia, a cebola picada, os cominhos e as ervas.",
   "Molda 2 hambúrgueres e coze-os em pouco azeite, 4 minutos de cada lado.",
   "Serve com a salada e o iogurte temperado com ervas."],
  br="Hambúrgueres de grão-de-bico com salada e iogurte")
R("bife-de-novilho-com-legumes-salteados", "Bife de novilho com legumes salteados e batata-doce", "L", 25,
  [("vaca", 140), ("bat_doce", 150), ("curgete", 100), ("cogumelos", 80), ("azeite", 6), ("alho", 5), Q("sal_pimenta")],
  ["Coze a batata-doce em cubos durante 12 minutos.",
   "Salteia a curgete e os cogumelos com alho e metade do azeite.",
   "Grelha o bife a gosto e serve com os legumes e a batata-doce."],
  br="Bife bovino com legumes salteados e batata-doce")
R("lentilhas-estufadas-com-legumes-e-ovo", "Lentilhas estufadas com legumes e ovo", "L D", 30,
  [("lentilhas", 60), ("cenoura", 80), ("tomate_lata", 120), ("cebola", 40), ("ovo", 2, "un"), ("azeite", 6), Q("cominhos"), Q("louro")],
  ["Aloura a cebola e a cenoura no azeite.",
   "Junta as lentilhas, o tomate, os cominhos, o louro e 300 ml de água e deixa cozinhar 20 minutos.",
   "Abre duas covas, parte lá os ovos, tapa e deixa 5 minutos até a clara ficar firme."],
  br="Lentilha refogada com legumes e ovo")
R("frango-com-arroz-de-tomate-e-feijao", "Frango estufado com arroz de tomate e feijão", "L", 40,
  [("frango_coxa", 150), ("arroz_int", 40), ("feijao_preto", 80), ("tomate_lata", 120), ("cebola", 40), ("pimento", 50), ("azeite", 5), Q("louro")],
  ["Aloura a cebola e o pimento no azeite, junta o frango e deixa corar.",
   "Junta o tomate, o louro e um pouco de água e deixa estufar 20 minutos.",
   "À parte, coze o arroz e junta o feijão no fim.",
   "Serve o frango com o arroz e o feijão."])
R("salada-de-quinoa-com-feta-e-grao", "Salada morna de quinoa, grão e feta", "L", 20,
  [("quinoa", 45), ("grao", 100), ("q_feta", 40), ("pepino", 80), ("tomate_cherry", 100), ("rucula", 30), ("azeite", 6), ("limao", 10), Q("hortela")],
  ["Coze a quinoa durante 12 minutos e deixa amornar.",
   "Junta o grão, o pepino, o tomate-cereja, a rúcula e a hortelã.",
   "Tempera com azeite e limão e esfarela o feta por cima."])
R("cavala-grelhada-com-salada-e-batata", "Cavala grelhada com batata e salada verde", "L D", 25,
  [("cavala", 130), ("batata", 130), ("alface", 60), ("pepino", 60), ("tomate", 80), ("azeite", 4), ("limao", 10), Q("sal_pimenta")],
  ["Coze a batata com pele durante 15 minutos.",
   "Grelha a cavala 4 minutos de cada lado.",
   "Serve com a batata e a salada temperada com azeite e limão."],
  br="Cavalinha grelhada com batata e salada verde")
R("polvo-no-forno-com-batata-e-couve", "Polvo no forno com batata a murro e couve", "L", 40,
  [("polvo", 160), ("batata", 160), ("couve", 120), ("alho", 8), ("azeite", 10), Q("sal_pimenta")],
  ["Aquece o forno a 200 ºC e assa as batatas pequenas com pele durante 30 minutos; depois esmaga-as ligeiramente.",
   "Junta o polvo cozido ao tabuleiro, rega com o azeite e o alho laminado e deixa mais 10 minutos.",
   "Salteia a couve e serve tudo junto."])
R("tortilha-enrolada-de-frango-e-humus", "Tortilha enrolada de frango, húmus e legumes", "L", 15,
  [("tortilha", 60), ("frango", 110), ("humus", 40), ("alface", 30), ("cenoura", 50), ("pimento", 50), Q("sal_pimenta")],
  ["Grelha o frango e corta em tiras.",
   "Barra a tortilha com o húmus.",
   "Junta o frango, as folhas, a cenoura ralada e o pimento e enrola bem."])
R("arroz-de-frango-no-forno", "Arroz de frango no forno com legumes", "L", 45,
  [("frango_coxa", 140), ("arroz_int", 50), ("cenoura", 60), ("ervilhas", 60), ("cebola", 40), ("caldo", 250), ("azeite", 5), Q("louro")],
  ["Coze o frango no caldo com o louro durante 20 minutos e desfia-o.",
   "Aloura a cebola no azeite, junta o arroz, a cenoura e o caldo e deixa cozinhar 15 minutos.",
   "Envolve o frango e as ervilhas, passa para um tabuleiro e leva ao forno a 200 ºC durante 10 minutos."])
R("dourada-no-forno-com-legumes", "Dourada no forno com batata e legumes", "L D", 35,
  [("dourada", 170), ("batata", 130), ("curgete", 100), ("cebola", 40), ("tomate", 80), ("azeite", 6), ("limao", 10), Q("ervas")],
  ["Aquece o forno a 200 ºC.",
   "Num tabuleiro, põe a batata às rodelas finas, a cebola, a curgete e o tomate com o azeite.",
   "Põe o peixe por cima com limão e ervas e leva ao forno durante 25 minutos."],
  br="Tilápia assada com batata e legumes")
R("feijoada-leve-de-legumes", "Feijoada leve de feijão-preto com couve e ovo", "L", 35,
  [("feijao_preto", 160), ("couve", 100), ("cenoura", 60), ("cebola", 40), ("ovo", 2, "un"), ("arroz_int", 30), ("azeite", 5), Q("louro"), Q("cominhos")],
  ["Coze o arroz integral.",
   "Aloura a cebola e a cenoura no azeite, junta o feijão, o louro, os cominhos e um pouco de água e deixa apurar 15 minutos.",
   "Salteia a couve às tiras e coze os ovos.",
   "Serve a feijoada com o arroz, a couve e os ovos."])
R("caril-suave-de-camarao-e-couve-flor", "Caril suave de camarão com couve-flor e arroz", "L", 25,
  [("camarao", 150), ("couve_flor", 120), ("ervilhas", 60), ("tomate_lata", 100), ("cebola", 40), ("arroz_int", 45), ("azeite", 5), ("caril", 3)],
  ["Coze o arroz integral.",
   "Aloura a cebola no azeite, junta o caril, o tomate e a couve-flor e cozinha 8 minutos.",
   "Junta o camarão e as ervilhas e deixa mais 5 minutos.",
   "Serve com o arroz."],
  br="Curry suave de camarão com couve-flor e arroz")
R("peru-estufado-com-cenoura-e-ervilhas", "Peru estufado com cenoura, ervilhas e batata", "L D", 35,
  [("peru", 150), ("cenoura", 80), ("ervilhas", 80), ("batata", 120), ("cebola", 40), ("tomate_lata", 80), ("azeite", 5), Q("louro")],
  ["Corta o peru em cubos e aloura com a cebola no azeite.",
   "Junta o tomate, a cenoura, a batata e o louro, com um pouco de água, e deixa estufar 20 minutos.",
   "Junta as ervilhas nos últimos 5 minutos."])
R("salada-de-feijao-preto-com-atum-e-ovo", "Salada de feijão-preto, atum, ovo e pimento", "L", 15,
  [("feijao_preto", 120), ("atum", 80), ("ovo", 1, "un"), ("pimento", 60), ("cebola", 20), ("tomate", 80), ("azeite", 6), Q("vinagre"), Q("ervas")],
  ["Coze o ovo durante 9 minutos.",
   "Junta o feijão, o atum, o pimento, a cebola e o tomate picados.",
   "Tempera com azeite, vinagre e ervas e serve com o ovo."])
R("massa-integral-com-frango-e-pesto", "Massa integral com frango, brócolos e pesto", "L", 20,
  [("massa_int", 55), ("frango", 120), ("brocolos", 120), ("pesto", 15), ("tomate_cherry", 60)],
  ["Coze a massa e, nos últimos 4 minutos, junta os brócolos à mesma água.",
   "Grelha o frango em tiras.",
   "Envolve tudo com o pesto e o tomate-cereja."],
  br="Macarrão integral com frango, brócolis e pesto")
R("cuscuz-com-legumes-e-grao", "Cuscuz com legumes assados, grão e iogurte", "L", 25,
  [("cuscuz", 50), ("grao", 120), ("curgete", 100), ("pimento", 80), ("iog_grego", 100), ("azeite", 6), Q("cominhos"), Q("hortela")],
  ["Assa a curgete e o pimento com azeite e cominhos a 200 ºC durante 20 minutos.",
   "Hidrata o cuscuz com o mesmo volume de água a ferver, tapado, 5 minutos.",
   "Junta o grão e os legumes e serve com o iogurte com hortelã."],
  br="Cuscuz marroquino com legumes assados, grão-de-bico e iogurte")
R("bacalhau-com-batata-doce-e-couve", "Bacalhau com batata-doce assada e couve", "L", 35,
  [("bacalhau", 160), ("bat_doce", 150), ("couve", 120), ("alho", 6), ("azeite", 8)],
  ["Aquece o forno a 200 ºC e assa a batata-doce às rodelas durante 20 minutos.",
   "Junta o bacalhau ao tabuleiro com o alho laminado e o azeite e deixa mais 12 minutos.",
   "Salteia a couve e serve."])
R("frango-grelhado-com-arroz-de-feijao", "Frango grelhado com arroz de feijão e salada", "L", 30,
  [("frango", 140), ("arroz_int", 40), ("feijao_enc", 80), ("alface", 60), ("tomate", 80), ("azeite", 6), ("limao", 10), Q("sal_pimenta")],
  ["Tempera o frango com limão, sal e pimenta e grelha 5 minutos de cada lado.",
   "Coze o arroz e junta o feijão no fim.",
   "Serve com a salada de alface e tomate."])

# ---------------------------------------------------------------------------
# Jantares leves (bons para a noite)
# ---------------------------------------------------------------------------
R("sopa-de-lentilhas-e-abobora", "Sopa de lentilhas e abóbora com queijo fresco", "D", 30,
  [("lentilhas", 45), ("abobora", 200), ("cenoura", 60), ("cebola", 40), ("q_fresco", 80), ("azeite", 5)],
  ["Num tacho, junta as lentilhas, a abóbora, a cenoura e a cebola com 600 ml de água e deixa cozer 20 minutos.",
   "Tritura e junta o azeite.",
   "Serve com o queijo fresco em cubos."])
R("creme-de-legumes-com-ovos", "Creme de legumes com ovos e pão de centeio", "D", 30,
  [("legumes_sopa", 300), ("ovo", 2, "un"), ("pao_centeio", 30), ("azeite", 5)],
  ["Coze os legumes em 500 ml de água durante 20 minutos e tritura com o azeite.",
   "Coze os ovos durante 7 minutos.",
   "Serve o creme com os ovos e o pão."])
R("omelete-de-cogumelos-e-salada", "Omelete de cogumelos com salada verde", "D", 15,
  [("ovo", 3, "un"), ("cogumelos", 120), ("alface", 60), ("tomate", 80), ("azeite", 5), Q("ervas"), Q("sal_pimenta")],
  ["Salteia os cogumelos laminados num pouco de azeite.",
   "Junta os ovos batidos e deixa firmar em lume brando.",
   "Serve com a salada temperada com o resto do azeite."])
R("pescada-com-pure-de-couve-flor", "Pescada grelhada com puré de couve-flor e espinafres", "D", 25,
  [("pescada", 170), ("couve_flor", 200), ("espinafres", 80), ("leite", 50), ("azeite", 6), Q("sal_pimenta")],
  ["Coze a couve-flor durante 12 minutos e tritura com o leite e metade do azeite.",
   "Grelha a pescada 3 minutos de cada lado.",
   "Salteia os espinafres e serve tudo junto."])
R("sopa-de-legumes-com-frango", "Sopa de legumes com frango desfiado", "D", 30,
  [("legumes_sopa", 250), ("feijao_verde", 80), ("frango", 110), ("batata", 60), ("azeite", 5)],
  ["Coze o frango em 700 ml de água durante 15 minutos, retira e desfia.",
   "Na mesma água, coze os legumes e a batata durante 15 minutos e tritura.",
   "Junta o feijão-verde às tiras, deixa cozer 5 minutos e serve com o frango desfiado e o azeite."])
R("salmao-com-legumes-salteados", "Salmão grelhado com legumes salteados", "D", 20,
  [("salmao", 120), ("curgete", 120), ("brocolos", 120), ("cenoura", 60), ("azeite", 3), ("limao", 10), Q("sal_pimenta")],
  ["Grelha o salmão 4 minutos de cada lado.",
   "Salteia os legumes em pouco azeite durante 5 minutos.",
   "Serve com limão."])
R("tofu-grelhado-com-legumes-e-quinoa", "Tofu grelhado com legumes e quinoa", "D", 20,
  [("tofu", 160), ("quinoa", 30), ("curgete", 100), ("pimento", 80), ("molho_soja", 8), ("azeite", 4), Q("gengibre")],
  ["Coze a quinoa durante 12 minutos.",
   "Grelha o tofu às fatias, 3 minutos de cada lado, e pincela com o molho de soja e o gengibre.",
   "Salteia os legumes e serve com a quinoa."])
R("creme-de-abobora-com-grao-tostado", "Creme de abóbora com grão tostado e iogurte", "D", 30,
  [("abobora", 250), ("cenoura", 80), ("cebola", 40), ("grao", 100), ("iog_grego", 100), ("azeite", 5), Q("cominhos")],
  ["Coze a abóbora, a cenoura e a cebola em 500 ml de água durante 20 minutos e tritura.",
   "Tosta o grão numa frigideira com os cominhos durante 5 minutos.",
   "Serve o creme com o iogurte e o grão por cima."])
R("peru-grelhado-com-pure-de-abobora", "Peru grelhado com puré de abóbora e feijão-verde", "D", 25,
  [("peru", 150), ("abobora", 200), ("feijao_verde", 120), ("azeite", 5), Q("ervas"), Q("sal_pimenta")],
  ["Coze a abóbora durante 12 minutos e esmaga com metade do azeite.",
   "Coze o feijão-verde e grelha o peru.",
   "Serve com ervas."])
R("salada-morna-de-salmao-e-batata", "Salada morna de salmão, batata e agrião", "D", 25,
  [("salmao", 110), ("batata", 120), ("agriao", 50), ("pepino", 60), ("iog_natural", 60), ("limao", 10), Q("ervas")],
  ["Coze a batata às rodelas durante 12 minutos.",
   "Grelha o salmão e desfaz em lascas.",
   "Junta o agrião, o pepino, a batata e o salmão e tempera com o iogurte, limão e ervas."])
R("frango-em-papelote-com-legumes", "Frango em papelote com legumes", "D", 30,
  [("frango", 140), ("curgete", 120), ("cenoura", 80), ("cebola", 30), ("azeite", 5), ("limao", 10), Q("ervas"), Q("sal_pimenta")],
  ["Aquece o forno a 200 ºC.",
   "Põe os legumes às tiras sobre papel vegetal, o frango por cima, ervas, limão e azeite.",
   "Fecha bem o papel e leva ao forno durante 22 minutos."])
R("sopa-de-peixe-leve", "Sopa de peixe com legumes", "D", 35,
  [("pescada", 140), ("legumes_sopa", 250), ("tomate", 100), ("batata", 60), ("cebola", 30), ("azeite", 5), Q("hortela")],
  ["Coze o peixe em 700 ml de água durante 8 minutos, retira e desfaz em lascas.",
   "Na mesma água, coze os legumes, o tomate, a batata e a cebola durante 15 minutos e tritura.",
   "Junta o peixe, o azeite e a hortelã."])
R("tortilha-de-espinafres-no-forno", "Tortilha de ovos e espinafres no forno com salada", "D", 25,
  [("ovo", 3, "un"), ("espinafres", 100), ("cebola", 30), ("q_fresco", 50), ("alface", 50), ("tomate", 80), ("azeite", 4)],
  ["Aquece o forno a 190 ºC.",
   "Aloura a cebola, junta os espinafres e deixa murchar.",
   "Bate os ovos com o queijo fresco, junta os espinafres e leva ao forno numa forma pequena durante 15 minutos.",
   "Serve com a salada."])
R("bacalhau-com-legumes-a-vapor", "Bacalhau com legumes a vapor e grão", "D", 25,
  [("bacalhau", 140), ("brocolos", 120), ("cenoura", 80), ("grao", 80), ("azeite", 8), ("alho", 4)],
  ["Coze o bacalhau, os brócolos e a cenoura a vapor durante 10 minutos.",
   "Aquece o grão.",
   "Serve com azeite e alho picado."])
R("cogumelos-recheados-com-queijo-e-salada", "Cogumelos recheados com ricota e espinafres, com quinoa", "D L", 30,
  [("cogumelos", 200), ("requeijao", 100), ("espinafres", 80), ("quinoa", 30), ("ovo", 1, "un"), ("azeite", 4), Q("ervas")],
  ["Aquece o forno a 200 ºC e coze a quinoa.",
   "Mistura o requeijão com o ovo e os espinafres picados.",
   "Recheia os cogumelos e leva ao forno durante 15 minutos.",
   "Serve com a quinoa."],
  br="Cogumelos recheados com ricota e espinafre, com quinoa")
R("sopa-de-grao-e-espinafres-com-ovo", "Sopa de grão e espinafres com ovo", "D", 25,
  [("grao", 120), ("espinafres", 80), ("cebola", 40), ("tomate", 80), ("ovo", 1, "un"), ("azeite", 5), Q("cominhos")],
  ["Aloura a cebola no azeite, junta o tomate, o grão, os cominhos e 500 ml de água e deixa cozer 10 minutos.",
   "Tritura metade da sopa e volta a juntar.",
   "Junta os espinafres e o ovo batido, mexendo, e deixa 2 minutos."])
R("bolinhos-de-pescada-no-forno", "Pataniscas de pescada no forno com salada", "D", 30,
  [("pescada", 160), ("ovo", 1, "un"), ("aveia", 20), ("cebola", 30), ("alface", 60), ("tomate", 80), ("azeite", 4), Q("ervas")],
  ["Aquece o forno a 200 ºC.",
   "Coze a pescada, desfaz e mistura com o ovo, a aveia, a cebola picada e as ervas.",
   "Faz pequenos bolinhos num tabuleiro com papel e leva ao forno durante 15 minutos.",
   "Serve com a salada."],
  br="Bolinhos de pescada assados com salada")
R("salada-de-frango-com-laranja-e-nozes", "Salada de frango com laranja, rúcula e nozes", "D", 15,
  [("frango", 130), ("laranja", 120), ("rucula", 50), ("nozes", 10), ("q_fresco", 40), ("azeite", 4), Q("sal_pimenta")],
  ["Grelha o frango e corta em tiras.",
   "Descasca a laranja e corta em gomos.",
   "Junta a rúcula, a laranja, o frango, o queijo fresco e as nozes e tempera com azeite."])
R("beringela-recheada-com-peru", "Beringela recheada com peru e tomate", "D", 40,
  [("beringela", 250), ("peru_picado", 120), ("tomate_lata", 120), ("cebola", 30), ("q_mozz", 30), ("azeite", 4), Q("ervas")],
  ["Aquece o forno a 200 ºC. Corta a beringela ao meio, retira o miolo e assa as metades durante 15 minutos.",
   "Aloura a cebola, a carne e o miolo picado, junta o tomate e deixa apurar 10 minutos.",
   "Recheia a beringela, cobre com a mozarela e leva ao forno mais 10 minutos."],
  br="Berinjela recheada com peru e tomate")
R("tofu-com-legumes-ao-vapor-e-sesamo", "Tofu com legumes a vapor, sésamo e arroz", "D", 20,
  [("tofu", 160), ("brocolos", 120), ("cenoura", 80), ("arroz_int", 30), ("sesamo", 6), ("molho_soja", 8)],
  ["Coze o arroz integral.",
   "Coze o tofu e os legumes a vapor durante 8 minutos.",
   "Tempera com o molho de soja e o sésamo e serve com o arroz."])
R("camarao-salteado-com-curgete", "Camarão salteado com curgete e ervilhas", "D", 15,
  [("camarao", 160), ("curgete", 200), ("ervilhas", 80), ("alho", 5), ("azeite", 6), ("limao", 10), Q("ervas")],
  ["Salteia o alho no azeite, junta o camarão e deixa 3 minutos.",
   "Junta a curgete em meias-luas e as ervilhas e salteia mais 4 minutos.",
   "Termina com limão e ervas."],
  br="Camarão salteado com abobrinha e ervilha")
R("creme-de-brocolos-com-sardinha", "Creme de brócolos com tosta de sardinha", "D", 25,
  [("brocolos", 200), ("batata", 60), ("cebola", 30), ("sardinha", 60), ("pao_centeio", 30), ("azeite", 3)],
  ["Coze os brócolos, a batata e a cebola em 500 ml de água durante 15 minutos e tritura com o azeite.",
   "Tosta o pão e cobre com a sardinha esmagada.",
   "Serve o creme com a tosta."])
R("ovos-no-forno-com-tomate-e-feta", "Ovos no forno com tomate, pimento e feta", "D L", 25,
  [("ovo", 2, "un"), ("tomate_lata", 200), ("pimento", 80), ("cebola", 30), ("q_feta", 30), ("pao_int", 30), ("azeite", 4), Q("cominhos")],
  ["Aloura a cebola e o pimento no azeite, junta o tomate e os cominhos e deixa apurar 8 minutos.",
   "Abre duas covas, parte os ovos e esfarela o feta por cima.",
   "Tapa e deixa 6 minutos em lume brando. Serve com o pão."])
R("salada-de-lentilhas-com-ovo-e-rucula", "Salada de lentilhas, ovo e rúcula", "D L", 20,
  [("lent_cozidas", 150), ("ovo", 2, "un"), ("rucula", 40), ("tomate_cherry", 80), ("cebola", 20), ("azeite", 5), Q("vinagre")],
  ["Coze os ovos durante 9 minutos.",
   "Junta as lentilhas, a rúcula, o tomate e a cebola picada.",
   "Tempera com azeite e vinagre e serve com os ovos."],
  br="Salada de lentilha, ovo e rúcula")
R("frango-ao-limao-com-espinafres-e-batata-doce", "Frango ao limão com espinafres e batata-doce", "D", 25,
  [("frango", 140), ("espinafres", 120), ("bat_doce", 100), ("limao", 15), ("azeite", 5), ("alho", 4), Q("sal_pimenta")],
  ["Coze a batata-doce em cubos durante 12 minutos.",
   "Grelha o frango e rega com limão.",
   "Salteia os espinafres com alho e azeite e serve."])

# ---------------------------------------------------------------------------
# Lanches
# ---------------------------------------------------------------------------
R("iogurte-grego-com-nozes", "Iogurte grego com nozes e canela", "MS AS", 2,
  [("iog_grego", 170), ("nozes", 10), Q("canela")],
  ["Serve o iogurte com as nozes partidas e canela."])
R("maca-com-manteiga-de-amendoim", "Maçã com manteiga de amendoim", "MS AS", 2,
  [("maca", 150), ("manteiga_amendoim", 15), ("iog_natural", 125)],
  ["Corta a maçã em gomos e serve com a manteiga de amendoim e o iogurte."])
R("tremocos-e-tomate-cereja", "Tremoços com tomate-cereja", "AS", 2,
  [("tremoco", 70), ("tomate_cherry", 100)],
  ["Serve os tremoços com o tomate-cereja."])
R("queijo-fresco-com-tomate-e-oregaos", "Queijo fresco com tomate e orégãos", "MS AS", 3,
  [("q_fresco", 100), ("tomate", 100), ("azeite", 2), Q("ervas")],
  ["Corta o queijo e o tomate às rodelas, rega com um fio de azeite e polvilha com orégãos."])
R("tosta-integral-com-requeijao-e-pera", "Tosta integral com requeijão e pera", "MS AS", 5,
  [("pao_int", 35), ("requeijao", 60), ("pera", 80)],
  ["Tosta o pão, barra com o requeijão e cobre com a pera às fatias."],
  br="Torrada integral com ricota e pera")
R("edamame-com-limao", "Edamame com limão e sal", "MS AS", 6,
  [("edamame", 100), ("limao", 5)],
  ["Coze o edamame em água a ferver durante 4 minutos.",
   "Escorre e tempera com limão e uma pitada de sal."],
  br="Edamame com limão e sal")
R("palitos-de-cenoura-com-humus", "Palitos de legumes com húmus", "AS", 5,
  [("cenoura", 80), ("pepino", 80), ("pimento", 50), ("humus", 50), ("iog_grego", 80)],
  ["Corta os legumes em palitos.",
   "Mistura o húmus com o iogurte e serve como molho."],
  br="Palitos de legumes com homus")
R("kefir-com-fruta", "Kefir com morangos e linhaça", "MS AS", 3,
  [("kefir", 200), ("morangos", 100), ("linhaca", 6)],
  ["Serve o kefir numa taça com os morangos e a linhaça."])
R("ovo-cozido-e-fruta", "Ovos cozidos com kiwi", "MS AS", 10,
  [("ovo", 2, "un"), ("kiwi", 100)],
  ["Coze os ovos durante 9 minutos e passa por água fria.",
   "Serve com o kiwi."])
R("cottage-com-pepino-e-ervas", "Queijo cottage com pepino, ervas e tosta", "AS", 5,
  [("cottage", 150), ("pepino", 80), ("pao_centeio", 25), Q("ervas")],
  ["Mistura o queijo cottage com o pepino picado e as ervas.",
   "Serve com a tosta de centeio."])
R("amendoas-e-laranja", "Amêndoas e laranja", "MS", 2,
  [("amendoas", 18), ("laranja", 150), ("iog_natural", 125)],
  ["Serve a laranja aos gomos com as amêndoas e o iogurte."])
R("batido-de-kefir-e-frutos-vermelhos", "Batido de kefir e frutos vermelhos", "MS AS", 3,
  [("kefir", 200), ("frutos_verm", 100), ("aveia", 10)],
  ["Tritura tudo e bebe fresco."],
  br="Vitamina de kefir e frutas vermelhas")
R("iogurte-de-soja-com-cacau-e-banana", "Iogurte de soja com cacau e banana", "AS", 3,
  [("iog_soja", 200), ("cacau", 5), ("banana", 60), ("abobora_sem", 8)],
  ["Mistura o cacau no iogurte, junta a banana às rodelas e as sementes."])
R("pudim-de-chia-com-manga", "Pudim de chia com manga", "MS AS", 5,
  [("chia", 15), ("beb_soja", 150), ("manga", 80), ("iog_soja", 100)],
  ["Mistura a chia com a bebida de soja e guarda no frigorífico pelo menos 2 horas.",
   "Serve com o iogurte e a manga em cubos."])
R("tosta-de-centeio-com-atum", "Tosta de centeio com pasta de atum e iogurte", "AS", 5,
  [("pao_centeio", 35), ("atum", 50), ("iog_grego", 40), ("pepino", 40), Q("ervas")],
  ["Mistura o atum com o iogurte e as ervas.",
   "Barra o pão e cobre com o pepino às rodelas."],
  br="Torrada de centeio com pasta de atum e iogurte")
R("figos-secos-e-requeijao", "Requeijão com figos secos e nozes", "AS", 3,
  [("requeijao", 80), ("figo_seco", 20), ("nozes", 8)],
  ["Serve o requeijão com os figos picados e as nozes."],
  br="Ricota com figos secos e nozes")
R("iogurte-de-soja-com-frutos-vermelhos", "Iogurte de soja com frutos vermelhos e amêndoas", "MS AS", 3,
  [("iog_soja", 200), ("frutos_verm", 80), ("amendoas", 12)],
  ["Serve o iogurte com os frutos vermelhos e as amêndoas picadas."],
  br="Iogurte de soja com frutas vermelhas e amêndoas")
R("leite-com-cacau-e-banana", "Leite com cacau e banana", "AS", 3,
  [("leite", 250), ("cacau", 6), ("banana", 80)],
  ["Tritura o leite com o cacau e a banana e bebe fresco."])
R("mozarela-com-tomate-cereja-e-rucula", "Mozarela com tomate-cereja e rúcula", "AS", 3,
  [("q_mozz", 60), ("tomate_cherry", 100), ("rucula", 20), ("azeite", 2)],
  ["Serve a mozarela com o tomate-cereja, a rúcula e um fio de azeite."],
  br="Muçarela com tomate-cereja e rúcula")
R("pera-assada-com-iogurte", "Pera assada com canela e iogurte grego", "AS", 20,
  [("pera", 150), ("iog_grego", 120), ("amendoas", 8), Q("canela")],
  ["Corta a pera ao meio, polvilha com canela e leva ao forno a 190 ºC durante 15 minutos.",
   "Serve morna com o iogurte e as amêndoas."])
R("humus-com-tosta-de-centeio", "Húmus com tosta de centeio e cenoura", "AS", 3,
  [("humus", 60), ("pao_centeio", 30), ("cenoura", 80)],
  ["Serve o húmus com a tosta e a cenoura em palitos."],
  br="Homus com torrada de centeio e cenoura")
R("ameixas-e-nozes-com-iogurte", "Iogurte natural com ameixas secas e nozes", "MS AS", 2,
  [("iog_natural", 170), ("ameixa_seca", 20), ("nozes", 8)],
  ["Serve o iogurte com as ameixas picadas e as nozes."])
R("kiwi-com-queijo-fresco-e-sementes", "Kiwi com sementes de abóbora e queijo fresco", "MS", 3,
  [("kiwi", 120), ("abobora_sem", 10), ("q_fresco", 60)],
  ["Corta o kiwi e serve com o queijo fresco e as sementes de abóbora."])
R("ovo-cozido-com-tomate-cereja", "Ovo cozido com tomate-cereja e tosta", "AS", 10,
  [("ovo", 1, "un"), ("tomate_cherry", 100), ("pao_centeio", 25), ("q_fresco", 30)],
  ["Coze o ovo durante 9 minutos.",
   "Serve com o tomate-cereja, o queijo fresco e a tosta."])

# ---------------------------------------------------------------------------
# Mais variedade (refeições maiores para metas mais altas)
# ---------------------------------------------------------------------------
R("iogurte-grego-com-maca-assada-e-nozes", "Iogurte grego com maçã assada, aveia e nozes", "B", 15,
  [("iog_grego", 200), ("maca", 150), ("aveia", 25), ("nozes", 12), Q("canela")],
  ["Corta a maçã em cubos, polvilha com canela e leva ao micro-ondas 3 minutos ou ao forno 10 minutos.",
   "Serve sobre o iogurte com a aveia e as nozes."])
R("pao-integral-com-queijo-fresco-tomate-e-ovo", "Pão integral com queijo fresco, tomate e ovo", "B", 12,
  [("pao_int", 60), ("q_fresco", 70), ("tomate", 100), ("ovo", 1, "un"), ("azeite", 3), Q("ervas")],
  ["Coze o ovo durante 9 minutos.",
   "Barra o pão com o queijo fresco e cobre com o tomate, o ovo às rodelas, um fio de azeite e orégãos."])
R("batido-de-banana-e-manteiga-de-amendoim", "Batido de banana, aveia e manteiga de amendoim", "B AS", 5,
  [("banana", 100), ("leite", 250), ("aveia", 25), ("manteiga_amendoim", 15), ("iog_grego", 100)],
  ["Tritura tudo até ficar cremoso e bebe logo."],
  br="Vitamina de banana, aveia e pasta de amendoim")
R("arroz-de-atum-com-ervilhas", "Arroz de atum com ervilhas e cenoura", "L", 30,
  [("arroz_int", 60), ("atum", 100), ("ervilhas", 80), ("cenoura", 60), ("cebola", 40), ("tomate", 80), ("azeite", 8), Q("louro")],
  ["Aloura a cebola e a cenoura no azeite, junta o tomate e o louro.",
   "Junta o arroz e o dobro do volume de água e deixa cozinhar 20 minutos.",
   "Envolve o atum e as ervilhas nos últimos 5 minutos."])
R("frango-com-grao-e-pimentos", "Frango estufado com grão e pimentos", "L D", 30,
  [("frango", 130), ("grao", 120), ("pimento", 120), ("tomate_lata", 120), ("cebola", 40), ("azeite", 6), Q("pimentao_doce")],
  ["Aloura a cebola e o pimento às tiras no azeite.",
   "Junta o frango em cubos e deixa corar.",
   "Junta o tomate, o grão e o pimentão-doce e deixa estufar 15 minutos."],
  br="Frango refogado com grão-de-bico e pimentões")
R("pescada-com-arroz-de-legumes", "Pescada no forno com arroz de legumes", "L", 35,
  [("pescada", 170), ("arroz_int", 55), ("cenoura", 60), ("ervilhas", 60), ("pimento", 50), ("azeite", 8), ("limao", 10), Q("ervas")],
  ["Coze o arroz com a cenoura e o pimento picados; junta as ervilhas no fim.",
   "Leva a pescada ao forno a 200 ºC com limão, ervas e metade do azeite durante 15 minutos.",
   "Serve com o arroz e o resto do azeite."])
R("esparguete-integral-a-bolonhesa-de-peru", "Esparguete integral à bolonhesa de peru", "L", 30,
  [("massa_int", 65), ("peru_picado", 120), ("tomate_lata", 180), ("cenoura", 60), ("cebola", 40), ("azeite", 5), ("q_ralado", 8), Q("ervas")],
  ["Aloura a cebola e a cenoura picadas no azeite, junta a carne e deixa alourar.",
   "Junta o tomate e as ervas e deixa apurar 15 minutos.",
   "Coze o esparguete e serve com o molho e o queijo ralado."],
  br="Espaguete integral à bolonhesa de peru")
R("quinoa-com-salmao-e-abacate", "Quinoa com salmão, abacate e pepino", "L", 25,
  [("quinoa", 55), ("salmao", 120), ("abacate", 50), ("pepino", 80), ("rucula", 30), ("limao", 10), ("sesamo", 4)],
  ["Coze a quinoa durante 12 minutos.",
   "Grelha o salmão e desfaz em lascas.",
   "Junta a quinoa, o salmão, o abacate e o pepino em cubos e a rúcula, com limão e sésamo."])
R("tofu-com-feijao-preto-e-arroz", "Tofu com feijão-preto, arroz e couve", "L", 30,
  [("tofu", 140), ("feijao_preto", 120), ("arroz_int", 40), ("couve", 100), ("cebola", 40), ("azeite", 6), Q("cominhos"), Q("louro")],
  ["Coze o arroz integral.",
   "Aloura a cebola no azeite, junta o feijão, os cominhos e o louro e deixa apurar 10 minutos.",
   "Aloura o tofu em cubos e salteia a couve às tiras.",
   "Serve tudo junto."])
R("salada-de-frango-quinoa-e-abacate", "Salada de frango, quinoa e abacate", "L", 25,
  [("frango", 130), ("quinoa", 45), ("abacate", 50), ("tomate_cherry", 100), ("milho", 40), ("alface", 50), ("limao", 10), ("azeite", 4)],
  ["Coze a quinoa e grelha o frango.",
   "Junta as folhas, o tomate, o milho, o abacate e a quinoa.",
   "Corta o frango às tiras, põe por cima e tempera com limão e azeite."])
R("bacalhau-com-batata-e-grao", "Bacalhau cozido com batata, grão e couve", "L", 30,
  [("bacalhau", 150), ("batata", 150), ("grao", 80), ("couve", 120), ("ovo", 1, "un"), ("azeite", 10), ("alho", 4)],
  ["Coze a batata e a couve durante 15 minutos; junta o bacalhau nos últimos 8 minutos.",
   "Coze o ovo e aquece o grão.",
   "Serve com o azeite e o alho picado."])
R("pescada-com-ervilhas-e-ovo", "Pescada com ervilhas estufadas e ovo", "D", 25,
  [("pescada", 150), ("ervilhas", 120), ("cebola", 40), ("tomate", 80), ("ovo", 1, "un"), ("azeite", 5), Q("ervas")],
  ["Aloura a cebola no azeite, junta o tomate e as ervilhas e deixa estufar 10 minutos.",
   "Junta a pescada em postas e o ovo batido por cima, tapa e deixa 8 minutos."],
  br="Pescada com ervilha refogada e ovo")
R("omelete-de-batata-doce-e-espinafres", "Omelete de batata-doce e espinafres", "D", 25,
  [("ovo", 3, "un"), ("bat_doce", 100), ("espinafres", 80), ("cebola", 30), ("azeite", 4), Q("sal_pimenta")],
  ["Coze a batata-doce em cubos pequenos durante 8 minutos.",
   "Aloura a cebola, junta a batata-doce e os espinafres.",
   "Junta os ovos batidos e deixa firmar em lume brando, virando a meio."])
R("creme-de-cenoura-com-frango-grelhado", "Creme de cenoura e gengibre com frango grelhado", "D", 30,
  [("cenoura", 250), ("cebola", 40), ("batata", 60), ("frango", 120), ("azeite", 5), Q("gengibre")],
  ["Coze a cenoura, a cebola, a batata e o gengibre em 500 ml de água durante 20 minutos e tritura com o azeite.",
   "Grelha o frango e serve às tiras com o creme."])
R("batido-de-banana-e-aveia", "Batido de banana, aveia e iogurte", "MS AS", 5,
  [("banana", 100), ("iog_grego", 120), ("leite", 150), ("aveia", 20)],
  ["Tritura tudo e bebe logo."],
  br="Vitamina de banana, aveia e iogurte")
R("pao-de-centeio-com-queijo-fresco-e-nozes", "Pão de centeio com queijo fresco e nozes", "MS", 3,
  [("pao_centeio", 40), ("q_fresco", 60), ("nozes", 8)],
  ["Barra o pão com o queijo fresco e junta as nozes partidas."])
R("iogurte-grego-com-frutos-vermelhos-e-chia", "Iogurte grego com frutos vermelhos e chia", "MS AS", 3,
  [("iog_grego", 170), ("frutos_verm", 80), ("chia", 8)],
  ["Serve o iogurte com os frutos vermelhos e a chia."])
R("cajus-pera-e-iogurte", "Iogurte natural com pera e cajus", "AS", 3,
  [("iog_natural", 170), ("pera", 100), ("cajus", 12)],
  ["Corta a pera em cubos e serve com o iogurte e os cajus."],
  br="Iogurte natural com pera e castanhas-de-caju")

# ---------------------------------------------------------------------------
# Sem glúten, sem lactose e vegetarianas (para haver escolha em todas as restrições)
# ---------------------------------------------------------------------------
R("ovos-mexidos-com-batata-doce-e-espinafres", "Ovos mexidos com batata-doce e espinafres", "B", 15,
  [("ovo", 2, "un"), ("bat_doce", 120), ("espinafres", 60), ("azeite", 4), Q("sal_pimenta")],
  ["Coze a batata-doce em cubos pequenos durante 8 minutos.",
   "Salteia os espinafres em azeite, junta os ovos batidos e mexe em lume brando.",
   "Serve com a batata-doce."])
R("iogurte-grego-com-banana-e-sementes", "Iogurte grego com banana, chia e amêndoas", "B", 5,
  [("iog_grego", 220), ("banana", 100), ("chia", 10), ("amendoas", 12)],
  ["Numa taça, junta o iogurte, a banana às rodelas, a chia e as amêndoas picadas."])
R("batido-de-soja-banana-e-amendoim", "Batido de soja, banana e manteiga de amendoim", "B", 5,
  [("beb_soja", 250), ("banana", 100), ("manteiga_amendoim", 15), ("linhaca", 10), ("iog_soja", 125)],
  ["Tritura tudo até ficar cremoso e bebe logo."],
  br="Vitamina de soja, banana e pasta de amendoim")
R("tapioca-com-tofu-e-tomate", "Tapioca com tofu mexido e tomate", "B", 12,
  [("tapioca", 40), ("tofu", 120), ("tomate", 80), ("azeite", 4), Q("curcuma"), Q("sal_pimenta")],
  ["Aloura o tofu esfarelado no azeite com a curcuma durante 4 minutos.",
   "Espalha a goma de tapioca numa frigideira quente, 2 minutos de cada lado.",
   "Recheia com o tofu e o tomate em cubos."])
R("papas-de-quinoa-com-maca-e-amendoas", "Papas de quinoa com maçã, canela e amêndoas", "B", 20,
  [("quinoa", 40), ("beb_soja", 220), ("maca", 120), ("amendoas", 12), ("iog_soja", 125), Q("canela")],
  ["Coze a quinoa na bebida de soja com a canela durante 15 minutos, mexendo de vez em quando.",
   "Junta a maçã em cubos e serve com o iogurte de soja e as amêndoas."],
  br="Mingau de quinoa com maçã, canela e amêndoas")
R("omelete-de-cogumelos-com-batata", "Omelete de cogumelos com batata e tomate", "B", 15,
  [("ovo", 2, "un"), ("cogumelos", 100), ("batata", 100), ("tomate", 80), ("azeite", 4), Q("ervas")],
  ["Coze a batata em cubos durante 10 minutos.",
   "Salteia os cogumelos no azeite, junta os ovos batidos e deixa firmar.",
   "Serve com a batata e o tomate."])
R("pudim-de-chia-com-frutos-vermelhos", "Pudim de chia com frutos vermelhos e amêndoas", "B", 5,
  [("chia", 20), ("beb_soja", 200), ("iog_soja", 125), ("frutos_verm", 100), ("amendoas", 12)],
  ["Mistura a chia com a bebida de soja e guarda no frigorífico durante a noite.",
   "De manhã, junta o iogurte de soja, os frutos vermelhos e as amêndoas."])
R("tofu-mexido-com-espinafres-e-batata-doce", "Tofu mexido com espinafres e batata-doce", "B", 15,
  [("tofu", 150), ("espinafres", 60), ("bat_doce", 100), ("azeite", 4), Q("curcuma"), Q("sal_pimenta")],
  ["Coze a batata-doce em cubos durante 8 minutos.",
   "Aloura o tofu esfarelado com a curcuma no azeite e junta os espinafres.",
   "Serve com a batata-doce."])
R("banana-com-manteiga-de-amendoim", "Banana com manteiga de amendoim e sementes", "MS AS", 2,
  [("banana", 100), ("manteiga_amendoim", 15), ("abobora_sem", 8)],
  ["Corta a banana às rodelas e serve com a manteiga de amendoim e as sementes."],
  br="Banana com pasta de amendoim e sementes")
R("maca-com-amendoas-e-sementes", "Maçã com amêndoas e sementes de abóbora", "MS AS", 2,
  [("maca", 150), ("amendoas", 15), ("abobora_sem", 10)],
  ["Corta a maçã aos gomos e serve com as amêndoas e as sementes."])
R("massa-com-bolonhesa-de-lentilhas", "Massa integral com bolonhesa de lentilhas", "L D", 30,
  [("massa_int", 55), ("lentilhas", 50), ("tomate_lata", 200), ("cenoura", 60), ("cebola", 40), ("azeite", 6), ("q_ralado", 8), Q("ervas")],
  ["Aloura a cebola e a cenoura picadas no azeite.",
   "Junta as lentilhas, o tomate, as ervas e 200 ml de água e deixa cozer 20 minutos.",
   "Coze a massa e serve com o molho e o queijo ralado."],
  br="Macarrão integral com bolonhesa de lentilha")
R("arroz-de-tofu-e-legumes", "Arroz integral salteado com tofu, ovo e legumes", "L", 25,
  [("arroz_int", 45), ("tofu", 120), ("ovo", 1, "un"), ("ervilhas", 60), ("cenoura", 60), ("molho_soja", 10), ("azeite", 6)],
  ["Coze o arroz integral.",
   "Aloura o tofu em cubos no azeite e junta a cenoura e as ervilhas.",
   "Junta o arroz e o ovo batido, mexe até o ovo cozer e tempera com o molho de soja."])
R("quinoa-com-feijao-preto-e-abacate", "Quinoa com feijão-preto, abacate e milho", "L", 20,
  [("quinoa", 50), ("feijao_preto", 120), ("abacate", 50), ("milho", 50), ("tomate", 80), ("iog_grego", 80), ("limao", 10), Q("cominhos")],
  ["Coze a quinoa durante 12 minutos.",
   "Junta o feijão, o milho, o tomate e o abacate em cubos, com limão e cominhos.",
   "Serve com o iogurte por cima."])
R("tortilha-enrolada-de-humus-e-ovo", "Tortilha enrolada de húmus, ovo e legumes", "L", 15,
  [("tortilha", 60), ("humus", 50), ("ovo", 2, "un"), ("cenoura", 50), ("alface", 30), ("q_fresco", 40)],
  ["Coze os ovos durante 9 minutos.",
   "Barra a tortilha com o húmus e junta as folhas, a cenoura ralada, o queijo fresco e os ovos às rodelas.",
   "Enrola bem e corta ao meio."])
R("caril-suave-de-lentilhas-e-abobora", "Caril suave de lentilhas e abóbora com iogurte", "L D", 30,
  [("lentilhas", 60), ("abobora", 200), ("tomate_lata", 120), ("cebola", 40), ("iog_grego", 100), ("azeite", 5), ("caril", 3)],
  ["Aloura a cebola no azeite e junta o caril.",
   "Junta as lentilhas, a abóbora em cubos, o tomate e 300 ml de água e deixa cozer 20 minutos.",
   "Serve com o iogurte por cima."],
  br="Curry suave de lentilha e abóbora com iogurte")
