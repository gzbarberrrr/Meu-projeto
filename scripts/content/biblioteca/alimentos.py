"""
Tabela de composição usada para CALCULAR os valores das receitas (por 100 g de parte comestível, cru salvo indicação).
Valores de referência arredondados, com base na Tabela da Composição de Alimentos do INSA (Portugal)
e na TACO (Brasil). A nutricionista deve rever esta tabela uma vez: todas as receitas são recalculadas a partir dela.

Campos: nome pt-PT, nome pt-BR, secção do supermercado, proteína g, hidratos g, gordura g, fibra g, cálcio mg,
etiquetas, e (opcional) gramas por unidade para ingredientes contados à unidade.
Etiquetas: meat, fish, dairy, gluten, soy, flax, omega3, spicy, pt_only (não é comum no Brasil).
"""

F = {}


def food(key, pt, br, section, p, c, f, fib, ca, tags="", unit_g=None):
    F[key] = dict(pt=pt, br=br, section=section, p=p, c=c, f=f, fib=fib, ca=ca, tags=set(tags.split()), unit_g=unit_g)


# Laticínios e ovos
food("ovo", "Ovos", "Ovos", "dairy", 12.5, 0.5, 10, 0, 55, "", unit_g=55)
food("iog_grego", "Iogurte grego natural magro", "Iogurte grego natural desnatado", "dairy", 10, 4, 0.4, 0, 110, "dairy")
food("iog_natural", "Iogurte natural magro", "Iogurte natural desnatado", "dairy", 4.5, 6, 0.2, 0, 150, "dairy")
food("iog_soja", "Iogurte de soja natural", "Iogurte de soja natural", "dairy", 4, 2, 2.2, 0.6, 120, "soy")
food("kefir", "Kefir natural", "Kefir natural", "dairy", 3.5, 4.5, 1.5, 0, 120, "dairy")
food("leite", "Leite meio-gordo", "Leite semidesnatado", "dairy", 3.3, 4.8, 1.6, 0, 120, "dairy")
food("beb_soja", "Bebida de soja com cálcio", "Bebida de soja com cálcio", "dairy", 3.3, 2.5, 1.8, 0.5, 120, "soy")
food("q_fresco", "Queijo fresco magro", "Queijo minas frescal light", "dairy", 12, 3, 5, 0, 300, "dairy")
food("requeijao", "Requeijão", "Ricota fresca", "dairy", 10, 3.5, 8, 0, 230, "dairy")
food("cottage", "Queijo cottage", "Queijo cottage", "dairy", 11, 3.5, 4, 0, 80, "dairy")
food("q_mozz", "Mozarela fresca light", "Muçarela de búfala light", "dairy", 20, 1.5, 10, 0, 450, "dairy")
food("q_feta", "Queijo feta", "Queijo feta", "dairy", 14, 4, 21, 0, 490, "dairy")
food("q_ralado", "Queijo parmesão ralado", "Queijo parmesão ralado", "dairy", 33, 3, 28, 0, 1100, "dairy")

# Carne e peixe
food("frango", "Peito de frango", "Peito de frango", "meat_fish", 23, 0, 1.5, 0, 10, "meat")
food("frango_coxa", "Pernas de frango sem pele", "Sobrecoxa de frango sem pele", "meat_fish", 19, 0, 6, 0, 10, "meat")
food("peru", "Peito de peru", "Peito de peru", "meat_fish", 24, 0, 1, 0, 10, "meat")
food("peru_picado", "Carne picada de peru", "Carne moída de peru", "meat_fish", 20, 0, 7, 0, 15, "meat")
food("vaca", "Bife de novilho magro", "Patinho bovino", "meat_fish", 21, 0, 5, 0, 10, "meat")
food("vaca_picada", "Carne picada de novilho magra", "Carne moída magra (patinho)", "meat_fish", 20, 0, 7, 0, 12, "meat")
food("porco", "Lombo de porco", "Lombo suíno", "meat_fish", 22, 0, 5, 0, 10, "meat")
food("salmao", "Salmão", "Salmão", "meat_fish", 20, 0, 13, 0, 10, "fish omega3")
food("pescada", "Pescada", "Pescada", "meat_fish", 17, 0, 1, 0, 25, "fish")
food("bacalhau", "Bacalhau demolhado", "Bacalhau dessalgado", "meat_fish", 19, 0, 0.6, 0, 30, "fish")
food("dourada", "Dourada", "Tilápia", "meat_fish", 20, 0, 4, 0, 20, "fish")
food("atum", "Atum ao natural (lata)", "Atum ao natural (lata)", "pantry", 25, 0, 1, 0, 15, "fish")
food("sardinha", "Sardinhas em azeite (lata, escorridas)", "Sardinhas em azeite (lata, escorridas)", "pantry", 24, 0, 11, 0, 380, "fish omega3")
food("cavala", "Cavala", "Cavalinha", "meat_fish", 19, 0, 12, 0, 15, "fish omega3")
food("camarao", "Camarão descascado", "Camarão descascado", "frozen", 20, 0, 1, 0, 60, "fish")
food("polvo", "Polvo cozido", "Polvo cozido", "frozen", 25, 2, 2, 0, 100, "fish pt_only")

# Leguminosas e soja
food("grao", "Grão cozido", "Grão-de-bico cozido", "pantry", 8, 18, 2.5, 7, 45, "")
food("feijao_preto", "Feijão-preto cozido", "Feijão-preto cozido", "pantry", 8, 16, 0.5, 7, 35, "")
food("feijao_enc", "Feijão encarnado cozido", "Feijão vermelho cozido", "pantry", 8, 16, 0.5, 7, 35, "")
food("lentilhas", "Lentilhas vermelhas (secas)", "Lentilha vermelha (seca)", "pantry", 24, 48, 1.5, 11, 50, "")
food("lent_cozidas", "Lentilhas cozidas", "Lentilha cozida", "pantry", 9, 17, 0.4, 8, 19, "")
food("ervilhas", "Ervilhas", "Ervilha", "frozen", 5, 10, 0.4, 5, 25, "")
food("tofu", "Tofu firme", "Tofu firme", "other", 13, 2, 7, 1, 350, "soy")
food("edamame", "Edamame descascado", "Edamame sem casca", "frozen", 11, 9, 5, 5, 60, "soy")
food("tremoco", "Tremoços", "Tremoço", "pantry", 16, 7, 3, 5, 50, "pt_only")
food("humus", "Húmus", "Homus", "other", 7, 11, 9, 6, 40, "")

# Cereais, pão e tubérculos
food("aveia", "Flocos de aveia", "Aveia em flocos", "pantry", 13, 60, 7, 10, 50, "gluten")
food("arroz_int", "Arroz integral (cru)", "Arroz integral (cru)", "pantry", 7.5, 74, 2.7, 3.5, 20, "")
food("massa_int", "Massa integral (crua)", "Macarrão integral (cru)", "pantry", 13, 62, 2.5, 9, 30, "gluten")
food("quinoa", "Quinoa (crua)", "Quinoa (crua)", "pantry", 14, 57, 6, 7, 47, "")
food("cuscuz", "Cuscuz integral (cru)", "Cuscuz marroquino integral (cru)", "pantry", 13, 64, 2, 8, 30, "gluten")
food("batata", "Batata", "Batata", "produce", 2, 17, 0.1, 2, 10, "")
food("bat_doce", "Batata-doce", "Batata-doce", "produce", 1.6, 20, 0.1, 3, 30, "")
food("pao_int", "Pão integral", "Pão integral", "bakery", 9, 41, 3.5, 7, 60, "gluten")
food("pao_centeio", "Pão de centeio", "Pão de centeio", "bakery", 8, 45, 2, 7, 30, "gluten")
food("tortilha", "Tortilha de trigo integral", "Tortilha de trigo integral", "bakery", 9, 45, 7, 6, 100, "gluten")
food("tapioca", "Goma de tapioca", "Goma de tapioca", "pantry", 0.2, 54, 0, 0.5, 10, "")
food("milho", "Milho doce (lata, escorrido)", "Milho verde (lata, escorrido)", "pantry", 3, 17, 1.2, 2, 3, "")
food("broa", "Broa de milho", "Broa de milho", "bakery", 5, 48, 2, 4, 15, "gluten pt_only")

# Legumes
food("brocolos", "Brócolos", "Brócolis", "produce", 2.8, 4, 0.4, 2.6, 47, "")
food("espinafres", "Espinafres", "Espinafre", "produce", 2.9, 1.5, 0.4, 2.2, 99, "")
food("couve", "Couve-galega", "Couve-manteiga", "produce", 3, 4, 0.6, 4, 150, "")
food("couve_flor", "Couve-flor", "Couve-flor", "produce", 1.9, 3, 0.3, 2, 22, "")
food("cenoura", "Cenoura", "Cenoura", "produce", 0.9, 8, 0.2, 2.8, 33, "")
food("curgete", "Curgete", "Abobrinha", "produce", 1.2, 2.5, 0.3, 1, 16, "")
food("abobora", "Abóbora", "Abóbora", "produce", 1, 6, 0.1, 1, 21, "")
food("tomate", "Tomate", "Tomate", "produce", 0.9, 3, 0.2, 1.2, 10, "")
food("tomate_cherry", "Tomate-cereja", "Tomate-cereja", "produce", 0.9, 3.5, 0.2, 1.2, 10, "")
food("tomate_lata", "Tomate pelado (lata)", "Tomate pelado (lata)", "pantry", 1, 4, 0.2, 1, 30, "")
food("pimento", "Pimento", "Pimentão", "produce", 1, 5, 0.3, 2, 10, "")
food("cebola", "Cebola", "Cebola", "produce", 1.1, 8, 0.1, 1.7, 23, "")
food("alho", "Alho", "Alho", "produce", 6, 30, 0.5, 2, 180, "")
food("cogumelos", "Cogumelos", "Cogumelos", "produce", 3, 1, 0.3, 1, 3, "")
food("alface", "Mistura de folhas verdes", "Mix de folhas verdes", "produce", 1.3, 2, 0.2, 1.3, 35, "")
food("rucula", "Rúcula", "Rúcula", "produce", 2.6, 2, 0.7, 1.6, 160, "")
food("agriao", "Agrião", "Agrião", "produce", 2.3, 1.3, 0.1, 1.5, 120, "")
food("pepino", "Pepino", "Pepino", "produce", 0.6, 3, 0.1, 0.5, 16, "")
food("feijao_verde", "Feijão-verde", "Vagem", "produce", 1.8, 4, 0.2, 3, 37, "")
food("beringela", "Beringela", "Berinjela", "produce", 1, 3, 0.2, 3, 9, "")
food("legumes_sopa", "Legumes para sopa (cenoura, alho-francês, abóbora)", "Legumes para sopa (cenoura, alho-poró, abóbora)", "produce", 1.2, 5, 0.2, 2, 30, "")
food("abacate", "Abacate", "Abacate", "produce", 2, 2, 15, 7, 12, "")

# Fruta
food("frutos_verm", "Frutos vermelhos", "Frutas vermelhas", "frozen", 1, 8, 0.3, 5, 20, "")
food("morangos", "Morangos", "Morangos", "produce", 0.7, 6, 0.3, 2, 16, "")
food("banana", "Banana", "Banana", "produce", 1.1, 21, 0.3, 2.6, 5, "")
food("maca", "Maçã", "Maçã", "produce", 0.3, 12, 0.2, 2.4, 5, "")
food("pera", "Pera", "Pera", "produce", 0.4, 12, 0.1, 3, 9, "")
food("laranja", "Laranja", "Laranja", "produce", 0.9, 9, 0.1, 2, 40, "")
food("kiwi", "Kiwi", "Kiwi", "produce", 1.1, 11, 0.5, 3, 34, "")
food("manga", "Manga", "Manga", "produce", 0.8, 15, 0.4, 1.6, 11, "")
food("ananas", "Ananás", "Abacaxi", "produce", 0.5, 12, 0.1, 1.4, 13, "")
food("ameixa_seca", "Ameixas secas", "Ameixas secas", "pantry", 2.2, 55, 0.4, 7, 43, "")
food("figo_seco", "Figos secos", "Figos secos", "pantry", 3.3, 55, 0.9, 10, 160, "")
food("limao", "Limão", "Limão", "produce", 0.5, 3, 0.2, 1, 25, "")

# Gorduras, frutos secos e sementes
food("azeite", "Azeite", "Azeite", "pantry", 0, 0, 100, 0, 0, "")
food("nozes", "Nozes", "Nozes", "pantry", 15, 7, 65, 7, 98, "omega3")
food("amendoas", "Amêndoas", "Amêndoas", "pantry", 21, 10, 50, 12, 260, "")
food("cajus", "Cajus", "Castanhas-de-caju", "pantry", 18, 27, 44, 3, 37, "")
food("chia", "Sementes de chia", "Sementes de chia", "pantry", 17, 8, 31, 34, 630, "omega3")
food("linhaca", "Linhaça moída", "Linhaça moída", "pantry", 18, 2, 42, 27, 255, "flax omega3")
food("sesamo", "Sementes de sésamo", "Gergelim", "pantry", 18, 12, 50, 12, 975, "")
food("tahini", "Tahini (pasta de sésamo)", "Tahine (pasta de gergelim)", "pantry", 17, 10, 54, 9, 420, "")
food("manteiga_amendoim", "Manteiga de amendoim sem açúcar", "Pasta de amendoim integral", "pantry", 25, 14, 50, 6, 45, "")
food("abobora_sem", "Sementes de abóbora", "Sementes de abóbora", "pantry", 30, 10, 49, 6, 46, "")

# Outros
food("cacau", "Cacau em pó sem açúcar", "Cacau em pó 100%", "pantry", 20, 11, 14, 33, 130, "")
food("mel", "Mel", "Mel", "pantry", 0.3, 82, 0, 0, 6, "")
food("caril", "Caril em pó", "Curry em pó", "pantry", 13, 25, 14, 33, 480, "spicy")
food("piripiri", "Piripíri", "Pimenta-malagueta", "pantry", 2, 9, 0.4, 1.5, 14, "spicy")
food("molho_soja", "Molho de soja com pouco sal", "Molho shoyu com pouco sal", "pantry", 8, 5, 0, 0.8, 20, "soy gluten")
food("pesto", "Pesto de manjericão", "Pesto de manjericão", "other", 5, 6, 45, 2, 150, "dairy")
food("caldo", "Caldo de legumes caseiro", "Caldo de legumes caseiro", "other", 0.3, 1, 0, 0, 5, "")

# Temperos q.b. (não entram nas contas)
SEASONINGS = {
    "sal_pimenta": ("Sal e pimenta", "Sal e pimenta"),
    "ervas": ("Ervas aromáticas (salsa, coentros ou orégãos)", "Ervas frescas (salsinha, coentro ou orégano)"),
    "canela": ("Canela", "Canela"),
    "louro": ("Louro", "Louro"),
    "cominhos": ("Cominhos", "Cominho"),
    "pimentao_doce": ("Pimentão-doce", "Páprica doce"),
    "gengibre": ("Gengibre fresco", "Gengibre fresco"),
    "curcuma": ("Curcuma", "Cúrcuma"),
    "hortela": ("Hortelã", "Hortelã"),
    "vinagre": ("Vinagre", "Vinagre"),
    "baunilha": ("Baunilha", "Baunilha"),
}
