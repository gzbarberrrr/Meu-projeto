"""
Gera a biblioteca de conteúdo da NutriPhase a partir de alimentos.py, receitas.py e treinos.py:

  python3 scripts/content/biblioteca/gerar.py

Escreve:
  content/biblioteca.json                     (o mesmo formato de npm run content:import)
  public/conteudo/receitas/<slug>.svg         (imagem própria de cada receita)
  public/conteudo/treinos/<slug>.svg          (imagem própria de cada treino)
  public/conteudo/exercicios/<slug>.svg       (imagem de cada exercício, até haver vídeo)
  supabase/conteudo/biblioteca.sql            (para colar no Supabase: entra como RASCUNHO, por rever)

Os valores nutricionais são CALCULADOS a partir dos ingredientes. Nada é publicado aqui:
a publicação é feita no /admin, depois da revisão da nutricionista.
"""
import json
import math
import os
import re
import sys
import hashlib

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", "..", ".."))
sys.path.insert(0, HERE)

from alimentos import F, SEASONINGS  # noqa: E402
from receitas import RECIPES  # noqa: E402
from treinos import EXERCISES, WORKOUTS  # noqa: E402

# ---------------------------------------------------------------------------
# pt-PT → pt-BR
# ---------------------------------------------------------------------------
VERBS = {
    "Aquece": "Preaqueça", "Corta": "Corte", "Junta": "Junte", "Mistura": "Misture", "Coze": "Cozinhe", "Leva": "Leve",
    "Deixa": "Deixe", "Serve": "Sirva", "Tempera": "Tempere", "Salteia": "Refogue", "Escorre": "Escorra", "Bate": "Bata",
    "Põe": "Coloque", "Espalha": "Espalhe", "Grelha": "Grelhe", "Envolve": "Envolva", "Polvilha": "Polvilhe",
    "Tritura": "Bata no liquidificador", "Retira": "Retire", "Rega": "Regue", "Distribui": "Distribua", "Abre": "Abra",
    "Desfaz": "Desfaça", "Passa": "Passe", "Guarda": "Guarde", "Tosta": "Toste", "Termina": "Termine", "Faz": "Faça",
    "Esmaga": "Amasse", "Barra": "Cubra", "Cobre": "Cubra", "Recheia": "Recheie", "Molda": "Modele", "Hidrata": "Hidrate",
    "Aloura": "Doure", "Descasca": "Descasque", "Assa": "Asse", "Bebe": "Beba",
    "Come": "Coma", "Pincela": "Pincele", "Senta-te": "Sente-se", "Levanta-te": "Levante-se", "Deita-te": "Deite-se",
    "Ajoelha-te": "Ajoelhe-se", "Segura-te": "Segure-se", "Fica": "Fique", "Inspira": "Inspire", "Expira": "Expire",
    "Contrai": "Contraia", "Sobe": "Suba", "Dobra": "Dobre", "Estica": "Estique", "Roda": "Gire", "Caminha": "Caminhe",
    "Mantém": "Mantenha", "Apoia": "Apoie", "Segura": "Segure", "Repete": "Repita", "Troca": "Troque", "Marcha": "Marche",
    "Puxa": "Puxe", "Empurra": "Empurre", "Usa": "Use", "Alterna": "Alterne", "Inclina": "Incline", "Avança": "Avance",
    "Aproxima": "Aproxime", "Desce": "Desça", "Dá": "Dê", "Arredonda": "Arredonde", "Respira": "Respire", "Afasta": "Afaste", "Relaxa": "Relaxe", "Abre": "Abra", "Mexe": "Mexa", "Cozinha": "Cozinhe", "Na": "Na", "No": "No", "De": "De", "Nos": "Nos", "À": "À", "Quando": "Quando",
}
VERBS_INLINE = {
    " e mexe ": " e mexa ", "mexendo": "mexendo", " e deixa ": " e deixe ", " e tritura ": " e bata no liquidificador ",
    " e dobra-a": " e dobre", " e serve ": " e sirva ", " e junta ": " e junte ", " e enrola bem": " e enrole bem",
    " e corta ": " e corte ", " e desfia-o": " e desfie", " e desfaz ": " e desfaça ", " e esmaga ": " e amasse ",
    " e salteia ": " e refogue ", " e passa ": " e passe ", " e leva ": " e leve ", " e coze ": " e cozinhe ",
    " e grelha ": " e grelhe ", " e tempera ": " e tempere ", " e volta a juntar": " e volte a juntar",
    " e esfarela ": " e esfarele ", " e cobre ": " e cubra ", " e polvilha ": " e polvilhe ", " e pincela ": " e pincele ",
    " e rega ": " e regue ", " e mistura ": " e misture ", " e bebe ": " e beba ", " e come ": " e coma ",
    " e guarda ": " e guarde ", " e parte ": " e quebre ", " e escorre ": " e escorra ", "Escorre e tempera": "Escorra e tempere",
    ", retira e desfia.": ", retire e desfie.", ", retira e desfaz em lascas.": ", retire e desfaça em lascas.",
    "depois esmaga-as ligeiramente": "depois amasse-as levemente", "parte lá os ovos": "quebre os ovos nelas",
    ", parte os ovos": ", quebre os ovos", "coze-os": "cozinhe-os", "passa-os": "passe-os", "junta-a": "junte-a",
    " e retira ": " e retire ", "e corta em tiras": "e corte em tiras", "e desfaz em lascas": "e desfaça em lascas",
    "e corta em gomos": "e corte em gomos", " e volta a sentar-te devagar": " e volte a se sentar devagar", " e sobe": " e suba",
    " e desce ": " e desça ", " e empurra ": " e empurre ", " e baixa ": " e abaixe ", " e mantém": " e mantenha", " e volta": " e volte",
    " e troca": " e troque", " e sente a ": " e sinta a ", " e sente-a ": " e sinta-a ", "; expira ": "; expire ", ", mantém ": ", mantenha ",
    ", expira ": ", expire ", " e espera ": " e espere ", "como se fosses": "como se fosse", "te sentires": "se sentir", "sentires": "sentir",
    "consegues": "consegue", "podes": "pode", " e relaxa": " e relaxe", "quisesses": "quisesse", "aproximares": "aproximar",
    ", sobe ": ", suba ", ", desce ": ", desça ", " e expira": " e expire", "ao teu ritmo": "no seu ritmo", "Ao teu ritmo": "No seu ritmo",
    " e contrai": " e contraia", "mexe ": "mexa ", "e serve como molho": "e sirva como molho", "e serve com": "e sirva com",
}
NOT_VERBS = {"Na", "No", "De", "Nos", "À", "Quando", "Numa", "Num"}
WORDS = [
    ("num tabuleiro", "em uma assadeira"), ("Num tabuleiro", "Em uma assadeira"), ("um tabuleiro", "uma assadeira"),
    ("ao tabuleiro", "à assadeira"), ("Num tacho", "Em uma panela"), ("num tacho", "em uma panela"),
    ("os espinafres picados", "o espinafre picado"), ("os espinafres salteados", "o espinafre refogado"), ("espinafres salteados", "espinafre refogado"), ("espinafres picados", "espinafre picado"), ("os espinafres", "o espinafre"),
    ("Os espinafres", "O espinafre"), ("o feijão-verde", "a vagem"), ("a massa escorrida", "o macarrão escorrido"),
    ("o requeijão", "a ricota"), ("o pimentão-doce", "a páprica doce"), ("deixa cozer", "deixe cozinhar"), ("deixe cozer", "deixe cozinhar"),
    ("cozer", "cozinhar"), ("alourar", "dourar"), ("a meio", "na metade"), ("a respirar", "respirando"), ("a contar até", "contando até"),
    ("pequeno-almoço", "café da manhã"), ("Pequeno-almoço", "Café da manhã"), ("frigorífico", "geladeira"),
    ("tabuleiro", "assadeira"), ("tacho", "panela"), ("lume brando", "fogo baixo"), ("lume médio", "fogo médio"),
    ("ao lume", "ao fogo"), ("lume", "fogo"), ("taça", "tigela"), ("Taça", "Tigela"), ("varinha mágica", "liquidificador"),
    ("tosta", "torrada"), ("Tosta", "Torrada"), ("curgete", "abobrinha"), ("Curgete", "Abobrinha"),
    ("brócolos", "brócolis"), ("Brócolos", "Brócolis"), ("pimento", "pimentão"), ("Pimento", "Pimentão"),
    ("beringela", "berinjela"), ("Beringela", "Berinjela"), ("espinafres", "espinafre"), ("Espinafres", "Espinafre"),
    ("requeijão", "ricota"), ("Requeijão", "Ricota"), ("queijo fresco", "queijo minas frescal"),
    ("Queijo fresco", "Queijo minas frescal"), ("ananás", "abacaxi"), ("Ananás", "Abacaxi"), ("frutos vermelhos", "frutas vermelhas"),
    ("Frutos vermelhos", "Frutas vermelhas"), ("feijão encarnado", "feijão vermelho"), ("feijão-verde", "vagem"),
    ("Feijão-verde", "Vagem"), ("massa integral", "macarrão integral"), ("Massa integral", "Macarrão integral"),
    ("a massa", "o macarrão"), ("A massa", "O macarrão"), ("sésamo", "gergelim"), ("Sésamo", "Gergelim"),
    ("orégãos", "orégano"), ("coentros", "coentro"), ("caril", "curry"), ("Caril", "Curry"), ("húmus", "homus"),
    ("Húmus", "Homus"), ("mozarela", "muçarela"), ("Mozarela", "Muçarela"), ("demolhado", "dessalgado"),
    ("pimentão-doce", "páprica doce"), ("piripíri", "pimenta"), ("cavala", "cavalinha"), ("Cavala", "Cavalinha"),
    ("couve-galega", "couve-manteiga"), ("Batido", "Vitamina"), ("batido", "vitamina"), ("Papas de aveia", "Mingau de aveia"),
    ("as papas", "o mingau"), ("às papas", "ao mingau"), ("Queques", "Muffins"), ("queques", "muffins"), ("Pataniscas", "Bolinhos"),
    ("copo da", "copo do"), ("a gosto", "a gosto"), ("em cubos pequenos", "em cubinhos"), ("às rodelas", "em rodelas"),
    ("às fatias", "em fatias"), ("às tiras", "em tiras"), ("aos gomos", "em gomos"), ("Pão de centeio", "Pão de centeio"),
    ("bebida de soja", "bebida de soja"), ("grão escorrido", "grão-de-bico escorrido"), ("o grão", "o grão-de-bico"),
    ("O grão", "O grão-de-bico"), ("de grão", "de grão-de-bico"), ("com grão", "com grão-de-bico"), (", grão", ", grão-de-bico"),
    ("e grão", "e grão-de-bico"), ("e o grão", "e o grão-de-bico"), ("as lentilhas", "a lentilha"), ("As lentilhas", "A lentilha"),
    ("de lentilhas", "de lentilha"), ("com lentilhas", "com lentilha"), ("Lentilhas", "Lentilha"),
    ("a abóbora", "a abóbora"), ("guarda-se", "conserva-se"), ("Guardam-se", "Conservam-se"),
    ("tremoços", "tremoços"), ("à largura das ancas", "na largura do quadril"), ("até à altura da anca", "até a altura do quadril"),
    ("a anca", "o quadril"), ("A anca", "O quadril"), ("da anca", "do quadril"), ("na anca", "no quadril"), ("Ancas", "Quadris"),
    ("ancas", "quadris"), ("numa", "em uma"), ("num", "em um"), ("Numa", "Em uma"), ("Num", "Em um"), ("sítio", "lugar"),
    ("até à", "até a"), ("até ao", "até o"), ("cogumelos laminados", "cogumelos fatiados"), ("amêndoas laminadas", "amêndoas laminadas"),
]


def to_br(text):
    s = " " + text
    for a, b in VERBS_INLINE.items():
        s = s.replace(a, b)
    s = s[1:]
    first = s.split(" ", 1)
    word, punct = first[0].rstrip(","), first[0][len(first[0].rstrip(",")):]
    if word in VERBS:
        s = VERBS[word] + punct + (" " + first[1] if len(first) > 1 else "")
    for sent in re.split(r"(?<=\. )", s):
        pass
    # Verbo no início de cada frase seguinte (depois de ". ").
    def fix_sentence(m):
        w = m.group(2)
        return m.group(1) + VERBS.get(w, w)
    s = re.sub(r"(\. |; )([A-ZÀ-Úa-zà-ú]+(?:-te)?)", fix_sentence, s)
    # Verbos a meio da frase (depois de vírgula, ponto e vírgula ou "e").
    for pt, br in VERBS.items():
        if pt in NOT_VERBS:
            continue
        s = re.sub(r"(?<=[,;] )" + re.escape(pt.lower()) + r"\b(?!-)|(?<=\be )" + re.escape(pt.lower()) + r"\b(?!-)", br.lower(), s)
        if pt.endswith("-te"):
            s = re.sub(r"(?<=[,;] )" + re.escape(pt.lower()), br.lower(), s)
    s = s.replace("Preaqueça o forno", "@@FORNO@@").replace("Preaqueça", "Aqueça").replace("@@FORNO@@", "Preaqueça o forno")
    s = s.replace("preaqueça", "aqueça")
    for a, b in WORDS:
        s = re.sub(r"(?<![\wÀ-ú-])" + re.escape(a) + r"(?![\wÀ-ú-])", b, s)
    s = s.replace("grão-de-bico-de-bico", "grão-de-bico")
    return s


# ---------------------------------------------------------------------------
# Cálculo nutricional e etiquetas
# ---------------------------------------------------------------------------
MAIN = {"breakfast", "lunch", "dinner"}
MEALS = {"B": "breakfast", "MS": "morning_snack", "L": "lunch", "AS": "afternoon_snack", "D": "dinner"}


def grams(ing):
    if len(ing) == 3:
        return F[ing[0]]["unit_g"] * ing[1]
    return ing[1]


def nutrition(recipe):
    tot = dict(p=0.0, c=0.0, f=0.0, fib=0.0, ca=0.0)
    for ing in recipe["ingredients"]:
        if len(ing) == 1:
            continue
        food, g = F[ing[0]], grams(ing)
        for k in tot:
            tot[k] += food[k] * g / 100
    kcal = round(4 * tot["p"] + 4 * tot["c"] + 9 * tot["f"])
    return dict(kcal=kcal, protein_g=round(tot["p"], 1), carbs_g=round(tot["c"], 1), fat_g=round(tot["f"], 1),
                fiber_g=round(tot["fib"], 1), calcium_mg=int(round(tot["ca"])))


def tags_of(recipe):
    t = set()
    for ing in recipe["ingredients"]:
        if len(ing) > 1:
            t |= F[ing[0]]["tags"]
    return t


def classify(recipe, n):
    meals = [MEALS[m] for m in recipe["meals"]]
    is_main = any(m in MAIN for m in meals)
    t = tags_of(recipe)
    suitable = []
    if not (t & {"meat", "fish"}):
        suitable.append("vegetarian")
    if "dairy" not in t:
        suitable.append("lactose_free")
    if "gluten" not in t:
        suitable.append("gluten_free")
    if "fish" not in t:
        suitable.append("fish_free")
    benefits = []
    if n["protein_g"] >= (25 if is_main else 12):
        benefits.append("high_protein")
    if n["calcium_mg"] >= (300 if is_main else 200):
        benefits.append("bone_health")
    if t & {"soy", "flax"}:
        benefits.append("phytoestrogens")
    if n["fiber_g"] >= (7 if is_main else 4):
        benefits.append("fiber")
    spicy = "spicy" in t
    if not spicy:
        benefits.append("no_spicy")
    if "dinner" in meals and n["kcal"] <= 480 and n["fat_g"] <= 20 and not spicy:
        benefits.append("light_dinner_for_sleep")
    helps = []
    if "phytoestrogens" in benefits or ("light_dinner_for_sleep" in benefits):
        helps.append("hot_flashes")
    if "light_dinner_for_sleep" in benefits:
        helps += ["night_sweats", "insomnia"]
    if "omega3" in t:
        helps += ["joint_pain", "brain_fog"]
    if "high_protein" in benefits:
        helps.append("fatigue")
    if "high_protein" in benefits and "fiber" in benefits:
        helps.append("belly_weight")
    if "fiber" in benefits and not ("dairy" in t and is_main is False and n["fiber_g"] < 5):
        helps.append("bloating") if n["fiber_g"] >= 4 and "kefir" in [i[0] for i in recipe["ingredients"]] else None
    if n["protein_g"] >= 20 and "omega3" in t:
        helps.append("anxiety")
    regions = ["PT"] if "pt_only" in t else ["PT", "BR"]
    return meals, sorted(set(suitable)), benefits, sorted(set(helps)), regions


BENEFIT_TXT = {
    "pt-PT": {"high_protein": "rica em proteína", "bone_health": "boa para os ossos", "phytoestrogens": "com fitoestrogénios",
              "fiber": "com muita fibra", "light_dinner_for_sleep": "leve, para dormires melhor"},
    "pt-BR": {"high_protein": "rica em proteína", "bone_health": "boa para os ossos", "phytoestrogens": "com fitoestrógenos",
              "fiber": "com muita fibra", "light_dinner_for_sleep": "leve, para você dormir melhor"},
}


def summary(benefits, minutes, loc):
    parts = [BENEFIT_TXT[loc][b] for b in benefits if b in BENEFIT_TXT[loc]][:3]
    tempo = f"Pronta em {minutes} minutos" if minutes <= 15 else f"{minutes} minutos"
    if not parts:
        return f"{tempo}."
    txt = ", ".join(parts[:-1]) + (" e " if len(parts) > 1 else "") + parts[-1]
    return f"{tempo}, {txt}."


def portions(recipe, loc):
    protein_foods = [i for i in recipe["ingredients"] if len(i) > 1 and F[i[0]]["p"] >= 10 and F[i[0]]["f"] < 40]
    veg = sum(grams(i) for i in recipe["ingredients"] if len(i) > 1 and F[i[0]]["section"] == "produce" and F[i[0]]["c"] < 9)
    out = []
    if protein_foods:
        out.append("1 palma de proteína" if loc == "pt-PT" else "1 palma de proteína")
    if veg >= 150:
        out.append("½ prato de legumes")
    elif veg >= 60:
        out.append("legumes")
    if not out:
        out.append("1 dose")
    return " · ".join(out)


def ingredient_rows(recipe):
    rows = []
    pos = 0
    for ing in recipe["ingredients"]:
        pos += 1
        if len(ing) == 1:
            pt, br = SEASONINGS[ing[0]]
            rows.append(dict(position=pos, name={"pt-PT": pt, "pt-BR": br}, quantity=None, unit=None, region=None, section="pantry"))
            continue
        food = F[ing[0]]
        if len(ing) == 3:
            q, unit = ing[1], "un"
        else:
            q, unit = ing[1], "g"
            if food["section"] == "dairy" and ing[0] in ("leite", "beb_soja", "kefir"):
                unit = "ml"
            if ing[0] == "caldo":
                unit = "ml"
        rows.append(dict(position=pos, name={"pt-PT": food["pt"], "pt-BR": food["br"]}, quantity=q, unit=unit, region=None,
                         section=food["section"]))
    return rows


# ---------------------------------------------------------------------------
# Imagens (SVG próprio por receita, treino e exercício)
# ---------------------------------------------------------------------------
COLORS = {
    "produce": ["#7FA36B", "#C9653F", "#E3A33B", "#A8C686", "#D9534F", "#6F9E5B"],
    "meat_fish": ["#E8A48C", "#D98C72", "#F0C2A8"], "dairy": ["#F6F1E7", "#EFE6D2", "#FBF7F2"],
    "pantry": ["#D7B37A", "#B88A4E", "#E6C98F"], "bakery": ["#C7954F", "#A97A3E"], "frozen": ["#B0405A", "#7E3150", "#5F8F4C"],
    "other": ["#EDE3CF", "#C2B59B"],
}


def rng(seed):
    h = hashlib.sha256(seed.encode()).digest()
    i = 0
    while True:
        yield h[i % len(h)] / 255
        i += 1
        if i % len(h) == 0:
            h = hashlib.sha256(h).digest()


def recipe_svg(recipe):
    r = rng(recipe["slug"])
    bg = ["#F3E7DD", "#EFE3EA", "#E7EDE3", "#F6EBD9", "#E9E4F0"][int(next(r) * 5) % 5]
    parts = [f'<rect width="400" height="300" fill="{bg}"/>',
             '<ellipse cx="200" cy="165" rx="150" ry="118" fill="#000" opacity=".06"/>',
             '<circle cx="200" cy="150" r="125" fill="#FFFFFF"/>', '<circle cx="200" cy="150" r="104" fill="#FBF7F2"/>']
    ings = [i for i in recipe["ingredients"] if len(i) > 1]
    total = sum(grams(i) for i in ings) or 1
    for idx, ing in enumerate(sorted(ings, key=lambda i: -grams(i))):
        food = F[ing[0]]
        palette = COLORS[food["section"]]
        color = palette[int(next(r) * len(palette)) % len(palette)]
        share = grams(ing) / total
        n = max(1, min(9, round(share * 14)))
        for _ in range(n):
            ang = next(r) * 2 * math.pi
            dist = next(r) * 70
            x, y = 200 + math.cos(ang) * dist, 150 + math.sin(ang) * dist * 0.9
            size = 10 + share * 40 * next(r) + 6
            shape = int(next(r) * 3)
            if shape == 0:
                parts.append(f'<circle cx="{x:.0f}" cy="{y:.0f}" r="{size / 2:.0f}" fill="{color}"/>')
            elif shape == 1:
                parts.append(f'<ellipse cx="{x:.0f}" cy="{y:.0f}" rx="{size / 1.6:.0f}" ry="{size / 2.8:.0f}" fill="{color}" '
                             f'transform="rotate({next(r) * 180:.0f} {x:.0f} {y:.0f})"/>')
            else:
                parts.append(f'<rect x="{x - size / 3:.0f}" y="{y - size / 3:.0f}" width="{size / 1.5:.0f}" height="{size / 1.5:.0f}" '
                             f'rx="4" fill="{color}" transform="rotate({next(r) * 90:.0f} {x:.0f} {y:.0f})"/>')
    if any(i[0] in ("ervas", "hortela") for i in recipe["ingredients"] if len(i) == 1):
        for _ in range(6):
            x, y = 140 + next(r) * 120, 100 + next(r) * 100
            parts.append(f'<ellipse cx="{x:.0f}" cy="{y:.0f}" rx="5" ry="2.5" fill="#4E7A3E" transform="rotate({next(r) * 180:.0f} {x:.0f} {y:.0f})"/>')
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300" role="img">{"".join(parts)}</svg>\n'


CAT_COLORS = {"strength": ("#6B3E5E", "#F3E3EC"), "walking_low_impact": ("#2F6B4F", "#E2EFE7"), "mobility": ("#A84E2C", "#F6E3D8"),
              "pelvic_floor": ("#7E3150", "#F4E1E8"), "breathing": ("#3E5E8C", "#E2E9F4")}


def workout_svg(slug, category, minutes):
    fg, bg = CAT_COLORS[category]
    r = rng(slug)
    parts = [f'<rect width="400" height="300" fill="{bg}"/>']
    for i in range(7):
        x, y = next(r) * 400, next(r) * 300
        parts.append(f'<circle cx="{x:.0f}" cy="{y:.0f}" r="{20 + next(r) * 60:.0f}" fill="{fg}" opacity="{0.06 + next(r) * 0.1:.2f}"/>')
    if category == "breathing":
        for k in range(4):
            parts.append(f'<circle cx="200" cy="150" r="{30 + k * 22}" fill="none" stroke="{fg}" stroke-width="4" opacity="{0.9 - k * 0.2:.1f}"/>')
    elif category == "walking_low_impact":
        pts = " ".join(f"{x},{150 + math.sin(x / 40 + next(r)) * 25:.0f}" for x in range(30, 380, 25))
        parts.append(f'<polyline points="{pts}" fill="none" stroke="{fg}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>')
    elif category == "mobility":
        parts.append(f'<path d="M80 220 Q200 40 320 220" fill="none" stroke="{fg}" stroke-width="10" stroke-linecap="round"/>')
    elif category == "pelvic_floor":
        parts.append(f'<path d="M120 120 Q200 230 280 120" fill="none" stroke="{fg}" stroke-width="10" stroke-linecap="round"/>')
        parts.append(f'<circle cx="200" cy="110" r="22" fill="{fg}"/>')
    else:
        parts.append(f'<rect x="110" y="140" width="180" height="20" rx="10" fill="{fg}"/>')
        parts.append(f'<rect x="90" y="115" width="30" height="70" rx="10" fill="{fg}"/><rect x="280" y="115" width="30" height="70" rx="10" fill="{fg}"/>')
    parts.append(f'<text x="200" y="270" text-anchor="middle" font-family="Georgia, serif" font-size="30" font-weight="700" fill="{fg}">{minutes} min</text>')
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300" role="img">{"".join(parts)}</svg>\n'


POSE = {
    # linhas simples (cabeça, tronco, braços, pernas) por tipo de exercício
    "stand": "M200 95 L200 175 M200 120 L165 150 M200 120 L235 150 M200 175 L180 240 M200 175 L220 240",
    "squat": "M200 105 L190 170 M195 125 L240 130 M195 125 L245 140 M190 170 L230 185 L215 240 M190 170 L160 190 L165 240",
    "floor": "M120 200 L230 200 M140 200 L120 230 M230 200 L280 230 M180 200 L170 235 M210 200 L215 235",
    "bridge": "M110 235 L150 205 L230 180 L260 235 M150 205 L140 235",
    "lunge": "M200 100 L200 170 M200 125 L170 150 M200 125 L230 150 M200 170 L245 200 L245 240 M200 170 L160 205 L135 240",
    "arms": "M200 100 L200 175 M200 120 L150 95 M200 120 L250 95 M200 175 L185 240 M200 175 L215 240",
    "sit": "M200 100 L200 170 M200 125 L170 150 M200 125 L230 150 M200 170 L245 170 L245 235 M160 175 L260 175",
    "side": "M130 210 L250 170 M150 205 L140 240 M200 190 L220 140 M250 170 L280 200",
}
HEAD = {"stand": (200, 80), "squat": (200, 90), "floor": (105, 195), "bridge": (98, 238), "lunge": (200, 85), "arms": (200, 85),
        "sit": (200, 85), "side": (118, 214)}


def exercise_svg(slug, pose):
    r = rng(slug)
    bg = ["#F3E3EC", "#E2EFE7", "#F6E3D8", "#E2E9F4"][int(next(r) * 4) % 4]
    hx, hy = HEAD[pose]
    return ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300" role="img">'
            f'<rect width="400" height="300" fill="{bg}"/><rect x="60" y="244" width="280" height="8" rx="4" fill="#6B3E5E" opacity=".25"/>'
            f'<path d="{POSE[pose]}" fill="none" stroke="#6B3E5E" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/>'
            f'<circle cx="{hx}" cy="{hy}" r="17" fill="#6B3E5E"/></svg>\n')


# ---------------------------------------------------------------------------
# Montagem
# ---------------------------------------------------------------------------
def build():
    out_recipes, seen = [], set()
    for rec in RECIPES:
        assert rec["slug"] not in seen, rec["slug"]
        seen.add(rec["slug"])
        n = nutrition(rec)
        meals, suitable, benefits, helps, regions = classify(rec, n)
        title_br = rec["br"] or to_br(rec["title"])
        out_recipes.append(dict(
            slug=rec["slug"],
            title={"pt-PT": rec["title"], "pt-BR": title_br},
            summary={"pt-PT": summary(benefits, rec["minutes"], "pt-PT"), "pt-BR": summary(benefits, rec["minutes"], "pt-BR")},
            portions={"pt-PT": portions(rec, "pt-PT"), "pt-BR": portions(rec, "pt-BR")},
            instructions={"pt-PT": rec["steps"], "pt-BR": [to_br(s) for s in rec["steps"]]},
            meal_types=meals, **n, prep_minutes=rec["minutes"], servings=1, suitable_for=suitable, benefits=benefits,
            helps_symptoms=helps, regions=regions, image_url=f"/conteudo/receitas/{rec['slug']}.svg", reviewed_by=None,
            ingredients=ingredient_rows(rec),
        ))
    out_ex = []
    for e in EXERCISES:
        out_ex.append(dict(slug=e["slug"], name={"pt-PT": e["name"], "pt-BR": e.get("name_br") or to_br(e["name"])},
                           instructions={"pt-PT": e["how"], "pt-BR": e.get("how_br") or to_br(e["how"])},
                           easier_version={"pt-PT": e["easier"], "pt-BR": e.get("easier_br") or to_br(e["easier"])} if e.get("easier") else None,
                           harder_version={"pt-PT": e["harder"], "pt-BR": e.get("harder_br") or to_br(e["harder"])} if e.get("harder") else None,
                           video_url=None, image_url=f"/conteudo/exercicios/{e['slug']}.svg", unsuitable_for=e.get("unsuitable", [])))
    ex_limits = {e["slug"]: set(e.get("unsuitable", [])) for e in EXERCISES}
    out_w = []
    for w in WORKOUTS:
        limits = set(w.get("unsuitable", []))
        for step in w["exercises"]:
            limits |= ex_limits[step["exercise"]]
        out_w.append(dict(slug=w["slug"], title={"pt-PT": w["title"], "pt-BR": w.get("title_br") or to_br(w["title"])},
                          description={"pt-PT": w["description"], "pt-BR": w.get("description_br") or to_br(w["description"])},
                          category=w["category"], level=w["level"], duration_minutes=w["minutes"],
                          low_energy_friendly=w.get("low_energy", False), unsuitable_for=sorted(limits),
                          image_url=f"/conteudo/treinos/{w['slug']}.svg", exercises=w["exercises"]))
    return out_recipes, out_ex, out_w


def sql_text(v):
    return "'" + str(v).replace("'", "''") + "'"


def sql_json(v):
    return sql_text(json.dumps(v, ensure_ascii=False)) + "::jsonb"


def sql_arr(v, cast="text[]"):
    return "array[" + ", ".join(sql_text(x) for x in v) + f"]::{cast}" if v else f"'{{}}'::{cast}"


def write_sql(recipes, exercises, workouts, path):
    L = ["-- NutriPhase: biblioteca de receitas e treinos (gerada por scripts/content/biblioteca/gerar.py).",
         "-- Entra como RASCUNHO (published = false). Publica-se no /admin depois da revisão da nutricionista.",
         "-- Pode ser corrida mais do que uma vez: atualiza o que já existe e nunca despublica nada.", ""]
    for r in recipes:
        L.append("insert into public.recipes (slug, title, summary, portions, instructions, meal_types, kcal, protein_g, carbs_g, fat_g, fiber_g, "
                 "calcium_mg, prep_minutes, servings, suitable_for, benefits, helps_symptoms, regions, image_url, is_sample, published) values ("
                 f"{sql_text(r['slug'])}, {sql_json(r['title'])}, {sql_json(r['summary'])}, {sql_json(r['portions'])}, "
                 f"{sql_json(r['instructions'])}, "
                 f"{sql_arr(r['meal_types'], 'public.meal_type[]')}, {r['kcal']}, {r['protein_g']}, {r['carbs_g']}, {r['fat_g']}, "
                 f"{r['fiber_g']}, {r['calcium_mg']}, {r['prep_minutes']}, 1, {sql_arr(r['suitable_for'])}, {sql_arr(r['benefits'])}, "
                 f"{sql_arr(r['helps_symptoms'])}, {sql_arr(r['regions'])}, {sql_text(r['image_url'])}, false, false)")
        L.append("on conflict (slug) do update set title = excluded.title, summary = excluded.summary, portions = excluded.portions, instructions = excluded.instructions, "
                 "meal_types = excluded.meal_types, kcal = excluded.kcal, protein_g = excluded.protein_g, carbs_g = excluded.carbs_g, "
                 "fat_g = excluded.fat_g, fiber_g = excluded.fiber_g, calcium_mg = excluded.calcium_mg, prep_minutes = excluded.prep_minutes, "
                 "suitable_for = excluded.suitable_for, benefits = excluded.benefits, helps_symptoms = excluded.helps_symptoms, "
                 "regions = excluded.regions, image_url = excluded.image_url;")
        L.append(f"delete from public.recipe_ingredients where recipe_id = (select id from public.recipes where slug = {sql_text(r['slug'])});")
        vals = ", ".join(
            f"({i['position']}, {sql_json(i['name'])}, {i['quantity'] if i['quantity'] is not None else 'null'}, "
            f"{sql_text(i['unit']) if i['unit'] else 'null'}, null, {sql_text(i['section'])})" for i in r["ingredients"])
        L.append("insert into public.recipe_ingredients (recipe_id, position, name, quantity, unit, region, supermarket_section) "
                 f"select r.id, v.position, v.name, v.quantity, v.unit, v.region, v.section from public.recipes r, (values {vals}) "
                 f"as v(position, name, quantity, unit, region, section) where r.slug = {sql_text(r['slug'])};")
    L.append("")
    for e in exercises:
        L.append("insert into public.exercises (slug, name, instructions, easier_version, harder_version, image_url, unsuitable_for) values ("
                 f"{sql_text(e['slug'])}, {sql_json(e['name'])}, {sql_json(e['instructions'])}, "
                 f"{sql_json(e['easier_version']) if e['easier_version'] else 'null'}, {sql_json(e['harder_version']) if e['harder_version'] else 'null'}, "
                 f"{sql_text(e['image_url'])}, {sql_arr(e['unsuitable_for'])}) on conflict (slug) do update set name = excluded.name, "
                 "instructions = excluded.instructions, easier_version = excluded.easier_version, harder_version = excluded.harder_version, "
                 "image_url = coalesce(public.exercises.image_url, excluded.image_url), unsuitable_for = excluded.unsuitable_for;")
    L.append("")
    for w in workouts:
        L.append("insert into public.workouts (slug, title, description, category, level, duration_minutes, low_energy_friendly, unsuitable_for, "
                 f"image_url, is_sample, published) values ({sql_text(w['slug'])}, {sql_json(w['title'])}, {sql_json(w['description'])}, "
                 f"{sql_text(w['category'])}, {sql_text(w['level'])}, {w['duration_minutes']}, {str(w['low_energy_friendly']).lower()}, "
                 f"{sql_arr(w['unsuitable_for'])}, {sql_text(w['image_url'])}, false, false) on conflict (slug) do update set title = excluded.title, "
                 "description = excluded.description, category = excluded.category, level = excluded.level, duration_minutes = excluded.duration_minutes, "
                 "low_energy_friendly = excluded.low_energy_friendly, unsuitable_for = excluded.unsuitable_for, image_url = excluded.image_url;")
        L.append(f"delete from public.workout_exercises where workout_id = (select id from public.workouts where slug = {sql_text(w['slug'])});")
        vals = ", ".join(
            f"({i + 1}, {sql_text(s['exercise'])}, {s.get('sets', 1)}, {s.get('reps') or 'null'}, {s.get('seconds') or 'null'}, {s.get('rest_seconds', 0)})"
            for i, s in enumerate(w["exercises"]))
        L.append("insert into public.workout_exercises (workout_id, position, exercise_id, sets, reps, seconds, rest_seconds) "
                 "select w.id, v.position, e.id, v.sets, v.reps::smallint, v.seconds::smallint, v.rest from public.workouts w, "
                 f"(values {vals}) as v(position, exercise, sets, reps, seconds, rest) join public.exercises e on e.slug = v.exercise "
                 f"where w.slug = {sql_text(w['slug'])};")
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w") as fh:
        fh.write("\n".join(L) + "\n")


def main():
    recipes, exercises, workouts = build()
    os.makedirs(os.path.join(ROOT, "content"), exist_ok=True)
    with open(os.path.join(ROOT, "content", "biblioteca.json"), "w") as fh:
        json.dump(dict(recipes=recipes, exercises=exercises, workouts=workouts), fh, ensure_ascii=False, indent=1)
        fh.write("\n")
    for sub in ("receitas", "treinos", "exercicios"):
        d = os.path.join(ROOT, "public", "conteudo", sub)
        os.makedirs(d, exist_ok=True)
        for f in os.listdir(d):
            os.remove(os.path.join(d, f))
    for rec in RECIPES:
        with open(os.path.join(ROOT, "public", "conteudo", "receitas", rec["slug"] + ".svg"), "w") as fh:
            fh.write(recipe_svg(rec))
    for w in WORKOUTS:
        with open(os.path.join(ROOT, "public", "conteudo", "treinos", w["slug"] + ".svg"), "w") as fh:
            fh.write(workout_svg(w["slug"], w["category"], w["minutes"]))
    for e in EXERCISES:
        with open(os.path.join(ROOT, "public", "conteudo", "exercicios", e["slug"] + ".svg"), "w") as fh:
            fh.write(exercise_svg(e["slug"], e["pose"]))
    write_sql(recipes, exercises, workouts, os.path.join(ROOT, "supabase", "conteudo", "biblioteca.sql"))
    if "--resumo" in sys.argv:
        for r in recipes:
            print(f"{r['slug'][:44]:44} {' '.join(m[:2] for m in r['meal_types']):10} {r['kcal']:4} P{r['protein_g']:5} F{r['fat_g']:5} "
                  f"fib{r['fiber_g']:5} Ca{r['calcium_mg']:5}  {','.join(b[:4] for b in r['benefits'])}")
    print(f"{len(recipes)} receitas, {len(exercises)} exercícios, {len(workouts)} treinos.")


if __name__ == "__main__":
    main()
