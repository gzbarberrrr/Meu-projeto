"""
Exercícios e treinos da biblioteca NutriPhase. Sem saltos e sem impacto; pensados para mulheres de 40 a 65 anos.
Cada frase começa por um verbo (a conversão para pt-BR é feita em gerar.py).
"""

EXERCISES = []
WORKOUTS = []


def E(slug, name, pose, how, easier=None, harder=None, unsuitable=(), **br):
    EXERCISES.append(dict(slug=slug, name=name, pose=pose, how=how, easier=easier, harder=harder, unsuitable=list(unsuitable), **br))


# Força
E("sentar-e-levantar-da-cadeira", "Sentar e levantar da cadeira", "squat",
  "Senta-te na ponta de uma cadeira firme, com os pés à largura das ancas. Levanta-te sem usar as mãos e volta a sentar-te devagar.",
  easier="Usa as mãos nos joelhos para ajudar a subir.", harder="Segura uma garrafa de água junto ao peito.")
E("agachamento-com-apoio", "Agachamento com apoio", "squat",
  "Segura-te às costas de uma cadeira. Dobra os joelhos como se fosses sentar e sobe, mantendo o peito aberto.",
  easier="Desce só um pouco, até onde te sentires confortável.", harder="Desce mais devagar, a contar até 4.", unsuitable=["knees"])
E("ponte-de-gluteos", "Ponte de glúteos", "bridge",
  "Deita-te de costas com os joelhos dobrados. Sobe a anca até o corpo ficar em linha e desce devagar.",
  easier="Sobe só metade do caminho.", harder="Fica 3 segundos lá em cima.")
E("ponte-numa-perna", "Ponte numa perna", "bridge",
  "Deita-te de costas com os joelhos dobrados e estica uma perna. Sobe a anca com a outra e desce devagar. Troca de perna a meio.",
  easier="Faz a ponte com os dois pés no chão.", unsuitable=["back"])
E("remada-com-garrafas", "Remada com garrafas de água", "arms",
  "Inclina o tronco para a frente com as costas direitas, uma garrafa em cada mão. Puxa as garrafas para junto da cintura e baixa devagar.",
  easier="Faz sem garrafas.", harder="Usa garrafas de 1,5 litros.", unsuitable=["back"])
E("flexoes-na-parede", "Flexões na parede", "arms",
  "Apoia as mãos na parede à altura dos ombros. Dobra os cotovelos até aproximares o peito da parede e empurra de volta.",
  easier="Aproxima os pés da parede.", harder="Faz as flexões apoiada numa mesa firme.", unsuitable=["shoulders"])
E("prancha-na-parede", "Prancha na parede", "arms",
  "Apoia os antebraços na parede e afasta os pés até o corpo ficar inclinado e direito. Mantém a posição a respirar com calma.",
  easier="Aproxima os pés da parede.", harder="Faz a prancha com os joelhos no chão.")
E("elevacao-de-calcanhares", "Elevação de calcanhares", "stand",
  "Fica de pé apoiada numa cadeira. Sobe para a ponta dos pés e desce devagar.",
  easier="Sobe só um pouco.", harder="Faz numa perna de cada vez.")
E("afundo-com-apoio", "Afundo com apoio", "lunge",
  "Dá um passo atrás, apoiada numa cadeira. Dobra os dois joelhos até onde te sentires bem e volta. Troca de perna.",
  easier="Faz passos mais curtos.", unsuitable=["knees"])
E("subir-ao-degrau", "Subir ao degrau", "lunge",
  "Sobe a um degrau baixo com um pé, junta o outro e desce. Alterna a perna que começa.",
  easier="Segura-te ao corrimão.", unsuitable=["knees"])
E("abducao-de-perna-deitada", "Abertura de perna deitada de lado", "side",
  "Deita-te de lado com as pernas esticadas. Sobe a perna de cima até à altura da anca e desce devagar. Troca de lado a meio.",
  easier="Dobra o joelho de baixo para teres mais apoio.")
E("press-de-ombros-com-garrafas", "Empurrar garrafas acima da cabeça", "arms",
  "Senta-te direita com uma garrafa em cada mão, junto aos ombros. Empurra as garrafas para cima e desce devagar.",
  easier="Faz sem garrafas.", unsuitable=["shoulders"])
E("quatro-apoios-braco-e-perna", "Quatro apoios: braço e perna", "floor",
  "Fica em quatro apoios. Estica um braço para a frente e a perna oposta para trás, mantém 2 segundos e volta. Alterna os lados.",
  easier="Estica só a perna.", unsuitable=["knees"])
E("passada-lateral", "Passos de lado", "stand",
  "Dobra ligeiramente os joelhos e dá passos largos de lado, 4 para cada lado.",
  easier="Dá passos mais curtos e com as pernas mais esticadas.")
E("inclinacao-de-anca-com-garrafas", "Inclinação da anca com garrafas", "squat",
  "Fica de pé com uma garrafa em cada mão. Leva a anca para trás com as costas direitas, deixando as garrafas descer junto às pernas, e volta a subir.",
  easier="Faz sem garrafas, com as mãos na anca.", unsuitable=["back"])
E("curl-de-bracos-com-garrafas", "Dobrar os braços com garrafas", "arms",
  "Fica de pé com uma garrafa em cada mão e os braços esticados. Dobra os cotovelos para subir as garrafas e desce devagar.",
  easier="Usa garrafas mais pequenas.")

# Mobilidade
E("rotacao-de-ombros", "Círculos com os ombros", "arms",
  "Fica de pé ou sentada. Faz círculos grandes e lentos com os ombros, para trás e depois para a frente.")
E("costas-de-gato", "Costas de gato", "floor",
  "Fica em quatro apoios. Arredonda as costas ao expirar e abre o peito ao inspirar, devagar.",
  easier="Faz sentada, com as mãos nos joelhos.", unsuitable=["knees"])
E("alongamento-posterior-sentada", "Alongar a parte de trás das pernas", "sit",
  "Senta-te na ponta de uma cadeira e estica uma perna à frente. Inclina o tronco para a frente com as costas direitas e mantém. Troca de perna.")
E("rotacao-do-tronco-sentada", "Rodar o tronco sentada", "sit",
  "Senta-te direita. Roda o tronco para um lado, com a mão nas costas da cadeira, mantém e troca de lado.")
E("circulos-de-anca", "Círculos com a anca", "stand",
  "Fica de pé com as mãos na cintura. Faz círculos lentos com a anca, para um lado e para o outro.")
E("alongamento-do-peito", "Abrir o peito na porta", "arms",
  "Apoia o antebraço na ombreira de uma porta. Avança um pouco o corpo até sentires o peito a esticar e mantém. Troca de lado.",
  unsuitable=["shoulders"])
E("postura-de-descanso", "Postura de descanso", "floor",
  "Ajoelha-te, senta-te sobre os calcanhares e leva os braços à frente, com a testa no chão ou numa almofada. Respira devagar.",
  easier="Põe uma almofada entre as coxas e os calcanhares.", unsuitable=["knees"])
E("inclinacao-lateral", "Inclinação para o lado", "stand",
  "Fica de pé. Sobe um braço por cima da cabeça e inclina o tronco para o lado oposto. Mantém e troca.")

# Caminhada e baixo impacto
E("caminhada-confortavel", "Caminhar a ritmo confortável", "stand",
  "Caminha a um ritmo em que consegues conversar sem esforço, com os braços soltos.")
E("caminhada-ritmo-vivo", "Caminhar a ritmo vivo", "stand",
  "Caminha mais depressa, a um ritmo em que ainda consegues falar, mas não cantar.")
E("marcha-no-lugar", "Marcha no lugar", "stand",
  "Marcha no lugar, a subir os joelhos e a mexer os braços. Bom para dias de chuva.",
  easier="Sobe menos os joelhos.")

# Pavimento pélvico
E("contracao-pavimento-pelvico", "Contração lenta do pavimento pélvico", "sit",
  "Senta-te direita. Contrai os músculos como se quisesses parar o xixi, mantém 5 segundos sem prender a respiração e relaxa 5 segundos.")
E("contracao-rapida-pavimento-pelvico", "Contrações rápidas do pavimento pélvico", "sit",
  "Senta-te direita. Contrai e relaxa os mesmos músculos depressa, 1 segundo de cada vez.")
E("ponte-com-contracao-pelvica", "Ponte com contração do pavimento pélvico", "bridge",
  "Deita-te de costas com os joelhos dobrados. Contrai o pavimento pélvico, sobe a anca, desce e relaxa.")

# Respiração
E("respiracao-4-6", "Respiração 4–6", "sit",
  "Senta-te confortável. Inspira pelo nariz a contar até 4 e expira devagar pela boca a contar até 6.")
E("respiracao-caixa", "Respiração em quadrado", "sit",
  "Inspira a contar até 4, mantém 4, expira 4 e espera 4. Repete com calma.")
E("respiracao-abdominal-deitada", "Respiração com a barriga, deitada", "floor",
  "Deita-te de costas com uma mão na barriga. Inspira devagar e sente a barriga subir; expira e sente-a descer.")
E("respiracao-fresca", "Respiração para o calor", "sit",
  "Senta-te num sítio fresco. Inspira devagar pelo nariz e expira ainda mais devagar pela boca, com os ombros soltos.")


def W(slug, title, category, level, minutes, description, exercises, low_energy=False):
    WORKOUTS.append(dict(slug=slug, title=title, category=category, level=level, minutes=minutes, description=description,
                         exercises=exercises, low_energy=low_energy))


def x(exercise, sets=1, reps=None, seconds=None, rest=0):
    d = dict(exercise=exercise, sets=sets, rest_seconds=rest)
    if reps:
        d["reps"] = reps
    if seconds:
        d["seconds"] = seconds
    return d


# Força: iniciação absoluta
W("forca-para-comecar-10", "Força para começar · 10 min", "strength", "absolute_beginner", 10,
  "Três exercícios simples para pernas e braços, com cadeira.",
  [x("sentar-e-levantar-da-cadeira", 2, 8, rest=45), x("flexoes-na-parede", 2, 8, rest=45), x("ponte-de-gluteos", 2, 10, rest=45)])
W("forca-para-comecar-20", "Força para começar · 20 min", "strength", "absolute_beginner", 20,
  "O corpo todo, devagar e sem saltos. Ideal para as primeiras semanas.",
  [x("sentar-e-levantar-da-cadeira", 3, 8, rest=60), x("flexoes-na-parede", 3, 8, rest=60), x("ponte-de-gluteos", 3, 10, rest=60),
   x("elevacao-de-calcanhares", 2, 12, rest=45), x("prancha-na-parede", 2, seconds=20, rest=45)])
W("pernas-fortes-20", "Pernas fortes · 20 min", "strength", "absolute_beginner", 20,
  "Para subir escadas e levantar do sofá com mais facilidade.",
  [x("sentar-e-levantar-da-cadeira", 3, 10, rest=60), x("elevacao-de-calcanhares", 3, 12, rest=45), x("abducao-de-perna-deitada", 2, 10, rest=45),
   x("ponte-de-gluteos", 3, 10, rest=60)])
W("bracos-e-costas-20", "Braços e costas · 20 min", "strength", "absolute_beginner", 20,
  "Para a postura e para carregar as compras sem esforço.",
  [x("flexoes-na-parede", 3, 8, rest=60), x("curl-de-bracos-com-garrafas", 3, 10, rest=45), x("prancha-na-parede", 3, seconds=20, rest=45),
   x("rotacao-de-ombros", 1, seconds=60)])
W("forca-suave-dia-sem-energia-10", "Força suave para dias sem energia · 10 min", "strength", "absolute_beginner", 10,
  "Pouco esforço, muito benefício. Para os dias difíceis.",
  [x("sentar-e-levantar-da-cadeira", 2, 6, rest=60), x("ponte-de-gluteos", 2, 8, rest=60), x("rotacao-de-ombros", 1, seconds=60)], low_energy=True)
W("ossos-fortes-30", "Ossos fortes · 30 min", "strength", "absolute_beginner", 30,
  "Exercícios com carga leve, que ajudam os ossos e os músculos.",
  [x("sentar-e-levantar-da-cadeira", 3, 10, rest=60), x("elevacao-de-calcanhares", 3, 15, rest=45), x("flexoes-na-parede", 3, 10, rest=60),
   x("ponte-de-gluteos", 3, 12, rest=60), x("curl-de-bracos-com-garrafas", 3, 10, rest=45), x("prancha-na-parede", 2, seconds=30, rest=45)])
W("forca-sem-chao-20", "Força sem ir ao chão · 20 min", "strength", "absolute_beginner", 20,
  "Tudo de pé ou sentada. Bom para joelhos sensíveis.",
  [x("sentar-e-levantar-da-cadeira", 3, 8, rest=60), x("flexoes-na-parede", 3, 8, rest=60), x("elevacao-de-calcanhares", 3, 12, rest=45),
   x("curl-de-bracos-com-garrafas", 3, 10, rest=45), x("passada-lateral", 2, 8, rest=45)])

# Força: iniciação
W("corpo-inteiro-10", "Corpo inteiro rápido · 10 min", "strength", "beginner", 10,
  "Um circuito curto para quando o tempo é pouco.",
  [x("agachamento-com-apoio", 2, 10, rest=30), x("remada-com-garrafas", 2, 10, rest=30), x("ponte-de-gluteos", 2, 12, rest=30)])
W("corpo-inteiro-20", "Corpo inteiro · 20 min", "strength", "beginner", 20,
  "Pernas, costas, braços e barriga, com garrafas de água.",
  [x("agachamento-com-apoio", 3, 10, rest=60), x("remada-com-garrafas", 3, 10, rest=60), x("ponte-de-gluteos", 3, 12, rest=45),
   x("press-de-ombros-com-garrafas", 2, 10, rest=45), x("prancha-na-parede", 2, seconds=30, rest=45)])
W("pernas-e-gluteos-20", "Pernas e glúteos · 20 min", "strength", "beginner", 20,
  "Para a força das pernas e o equilíbrio.",
  [x("afundo-com-apoio", 3, 8, rest=60), x("ponte-de-gluteos", 3, 12, rest=45), x("abducao-de-perna-deitada", 3, 12, rest=45),
   x("elevacao-de-calcanhares", 3, 15, rest=45)])
W("costas-e-postura-20", "Costas e postura · 20 min", "strength", "beginner", 20,
  "Para ficar mais direita e com menos dores nas costas.",
  [x("remada-com-garrafas", 3, 12, rest=60), x("quatro-apoios-braco-e-perna", 3, 8, rest=45), x("prancha-na-parede", 3, seconds=30, rest=45),
   x("alongamento-do-peito", 1, seconds=60)])
W("forca-e-equilibrio-30", "Força e equilíbrio · 30 min", "strength", "beginner", 30,
  "Mais estabilidade no dia a dia e menos risco de quedas.",
  [x("agachamento-com-apoio", 3, 10, rest=60), x("subir-ao-degrau", 3, 8, rest=60), x("remada-com-garrafas", 3, 10, rest=60),
   x("elevacao-de-calcanhares", 3, 15, rest=45), x("quatro-apoios-braco-e-perna", 2, 8, rest=45), x("passada-lateral", 2, 8, rest=45)])
W("forca-tranquila-30", "Força tranquila · 30 min", "strength", "beginner", 30,
  "Ritmo calmo, pausas longas, o corpo todo.",
  [x("sentar-e-levantar-da-cadeira", 3, 12, rest=60), x("flexoes-na-parede", 3, 10, rest=60), x("ponte-de-gluteos", 3, 15, rest=60),
   x("curl-de-bracos-com-garrafas", 3, 12, rest=45), x("abducao-de-perna-deitada", 2, 12, rest=45), x("prancha-na-parede", 2, seconds=30, rest=45)])
W("forca-sem-impacto-joelhos-20", "Força amiga dos joelhos · 20 min", "strength", "beginner", 20,
  "Sem agachamentos fundos nem degraus.",
  [x("ponte-de-gluteos", 3, 12, rest=45), x("abducao-de-perna-deitada", 3, 12, rest=45), x("remada-com-garrafas", 3, 10, rest=60),
   x("curl-de-bracos-com-garrafas", 3, 10, rest=45), x("prancha-na-parede", 2, seconds=30, rest=45)])

# Força: intermédio
W("corpo-inteiro-intermedio-20", "Corpo inteiro, mais desafio · 20 min", "strength", "intermediate", 20,
  "Para quem já treina: mais repetições e menos pausas.",
  [x("agachamento-com-apoio", 3, 12, rest=45), x("ponte-numa-perna", 3, 8, rest=45), x("remada-com-garrafas", 3, 12, rest=45),
   x("press-de-ombros-com-garrafas", 3, 10, rest=45)])
W("pernas-intermedio-30", "Pernas, mais desafio · 30 min", "strength", "intermediate", 30,
  "Força nas pernas e na anca, com garrafas.",
  [x("afundo-com-apoio", 4, 10, rest=60), x("inclinacao-de-anca-com-garrafas", 3, 12, rest=60), x("subir-ao-degrau", 3, 10, rest=60),
   x("ponte-numa-perna", 3, 10, rest=45), x("elevacao-de-calcanhares", 3, 20, rest=45)])
W("tronco-e-bracos-intermedio-30", "Tronco e braços, mais desafio · 30 min", "strength", "intermediate", 30,
  "Costas, ombros e braços fortes.",
  [x("remada-com-garrafas", 4, 12, rest=60), x("press-de-ombros-com-garrafas", 3, 12, rest=60), x("curl-de-bracos-com-garrafas", 3, 12, rest=45),
   x("quatro-apoios-braco-e-perna", 3, 10, rest=45), x("prancha-na-parede", 3, seconds=40, rest=45)])
W("circuito-intermedio-20", "Circuito de força · 20 min", "strength", "intermediate", 20,
  "Quatro exercícios seguidos, três voltas.",
  [x("agachamento-com-apoio", 3, 12, rest=30), x("remada-com-garrafas", 3, 12, rest=30), x("ponte-de-gluteos", 3, 15, rest=30),
   x("passada-lateral", 3, 10, rest=60)])

# Caminhada e baixo impacto
W("caminhada-leve-10", "Caminhada leve · 10 min", "walking_low_impact", "absolute_beginner", 10,
  "Dez minutos depois de uma refeição ajudam a digestão e o açúcar no sangue.", [x("caminhada-confortavel", 1, seconds=600)], low_energy=True)
W("caminhada-20", "Caminhada · 20 min", "walking_low_impact", "absolute_beginner", 20,
  "A um ritmo em que consegues conversar.", [x("caminhada-confortavel", 1, seconds=1200)])
W("caminhada-30", "Caminhada · 30 min", "walking_low_impact", "absolute_beginner", 30,
  "Meia hora ao teu ritmo, de preferência com luz do dia.", [x("caminhada-confortavel", 1, seconds=1800)])
W("caminhada-com-ritmo-20", "Caminhada com ritmo · 20 min", "walking_low_impact", "beginner", 20,
  "Alterna 2 minutos calmos com 1 minuto mais rápido.",
  [x("caminhada-confortavel", 1, seconds=300), x("caminhada-ritmo-vivo", 5, seconds=60, rest=120), x("caminhada-confortavel", 1, seconds=180)])
W("caminhada-com-ritmo-30", "Caminhada com ritmo · 30 min", "walking_low_impact", "beginner", 30,
  "Mais tempo a ritmo vivo, para o coração.",
  [x("caminhada-confortavel", 1, seconds=300), x("caminhada-ritmo-vivo", 6, seconds=120, rest=120), x("caminhada-confortavel", 1, seconds=180)])
W("marcha-em-casa-10", "Marcha em casa · 10 min", "walking_low_impact", "absolute_beginner", 10,
  "Para dias de chuva ou de pouco tempo.", [x("marcha-no-lugar", 5, seconds=90, rest=30)], low_energy=True)
W("marcha-em-casa-20", "Marcha em casa · 20 min", "walking_low_impact", "absolute_beginner", 20,
  "Marcha e passos de lado, sem sair de casa.",
  [x("marcha-no-lugar", 6, seconds=120, rest=30), x("passada-lateral", 2, 10, rest=30)])

# Mobilidade
W("mobilidade-da-manha-10", "Acordar o corpo · 10 min", "mobility", "absolute_beginner", 10,
  "Movimentos suaves para começar o dia sem rigidez.",
  [x("rotacao-de-ombros", 1, seconds=60), x("circulos-de-anca", 1, seconds=60), x("inclinacao-lateral", 2, seconds=30),
   x("rotacao-do-tronco-sentada", 2, seconds=30), x("alongamento-posterior-sentada", 2, seconds=30)], low_energy=True)
W("mobilidade-da-noite-10", "Soltar o corpo à noite · 10 min", "mobility", "absolute_beginner", 10,
  "Para relaxar antes de dormir.",
  [x("costas-de-gato", 2, 8), x("postura-de-descanso", 2, seconds=45), x("respiracao-abdominal-deitada", 1, seconds=120)], low_energy=True)
W("costas-soltas-20", "Costas soltas · 20 min", "mobility", "absolute_beginner", 20,
  "Para quem passa muito tempo sentada.",
  [x("costas-de-gato", 3, 8, rest=20), x("rotacao-do-tronco-sentada", 3, seconds=30, rest=20), x("alongamento-do-peito", 2, seconds=45),
   x("inclinacao-lateral", 2, seconds=30), x("postura-de-descanso", 2, seconds=60)])
W("ancas-e-ombros-20", "Ancas e ombros · 20 min", "mobility", "absolute_beginner", 20,
  "Mais amplitude nas articulações que mais doem.",
  [x("circulos-de-anca", 2, seconds=60), x("rotacao-de-ombros", 2, seconds=60), x("alongamento-posterior-sentada", 2, seconds=45),
   x("alongamento-do-peito", 2, seconds=45), x("ponte-de-gluteos", 2, 10)])
W("pausa-do-trabalho-10", "Pausa no trabalho · 10 min", "mobility", "absolute_beginner", 10,
  "Tudo sentada ou de pé, ao lado da secretária.",
  [x("rotacao-de-ombros", 1, seconds=60), x("rotacao-do-tronco-sentada", 2, seconds=30), x("alongamento-posterior-sentada", 2, seconds=30),
   x("elevacao-de-calcanhares", 2, 12)], low_energy=True)
W("articulacoes-felizes-20", "Articulações mais leves · 20 min", "mobility", "beginner", 20,
  "Mobilidade do corpo todo, devagar.",
  [x("rotacao-de-ombros", 2, seconds=45), x("circulos-de-anca", 2, seconds=45), x("costas-de-gato", 2, 8), x("inclinacao-lateral", 2, seconds=30),
   x("alongamento-posterior-sentada", 2, seconds=45), x("postura-de-descanso", 1, seconds=60)])

# Pavimento pélvico
W("pavimento-pelvico-5", "Pavimento pélvico · 5 min", "pelvic_floor", "absolute_beginner", 5,
  "Um exercício discreto que podes fazer em qualquer lado.",
  [x("contracao-pavimento-pelvico", 2, 8, rest=30), x("contracao-rapida-pavimento-pelvico", 1, 10)], low_energy=True)
W("pavimento-pelvico-10", "Pavimento pélvico · 10 min", "pelvic_floor", "absolute_beginner", 10,
  "Para prevenir perdas de urina e dar mais firmeza.",
  [x("contracao-pavimento-pelvico", 3, 8, rest=45), x("contracao-rapida-pavimento-pelvico", 2, 10, rest=30), x("ponte-com-contracao-pelvica", 2, 8, rest=45)])
W("pavimento-pelvico-e-respiracao-10", "Pavimento pélvico e respiração · 10 min", "pelvic_floor", "absolute_beginner", 10,
  "Contrair a expirar, relaxar a inspirar.",
  [x("respiracao-abdominal-deitada", 1, seconds=90), x("contracao-pavimento-pelvico", 3, 8, rest=30), x("ponte-com-contracao-pelvica", 2, 8, rest=30)])
W("pavimento-pelvico-rapido-5", "Contrações rápidas · 5 min", "pelvic_floor", "beginner", 5,
  "Para os momentos de tosse ou espirro.",
  [x("contracao-rapida-pavimento-pelvico", 3, 10, rest=30), x("contracao-pavimento-pelvico", 1, 6)])

# Respiração
W("respirar-para-acalmar-5", "Respirar para acalmar · 5 min", "breathing", "absolute_beginner", 5,
  "Para a ansiedade e os momentos de tensão.", [x("respiracao-4-6", 1, seconds=300)], low_energy=True)
W("respirar-no-afrontamento-5", "Respirar durante um afrontamento · 5 min", "breathing", "absolute_beginner", 5,
  "Respiração lenta que ajuda a passar a onda de calor.", [x("respiracao-fresca", 1, seconds=300)], low_energy=True)
W("respirar-para-dormir-10", "Respirar para adormecer · 10 min", "breathing", "absolute_beginner", 10,
  "Deitada, já na cama.", [x("respiracao-abdominal-deitada", 1, seconds=300), x("respiracao-4-6", 1, seconds=300)], low_energy=True)
W("respiracao-em-quadrado-10", "Respiração em quadrado · 10 min", "breathing", "absolute_beginner", 10,
  "Para recuperar a calma e a concentração.", [x("respiracao-caixa", 1, seconds=600)], low_energy=True)
W("respirar-de-manha-5", "Respirar ao acordar · 5 min", "breathing", "absolute_beginner", 5,
  "Cinco minutos para começar o dia com calma.", [x("respiracao-abdominal-deitada", 1, seconds=150), x("respiracao-4-6", 1, seconds=150)], low_energy=True)
