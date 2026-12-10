/**
 * Conteúdos "Aprender" (secção 9.5): artigos curtos, de cerca de 3 minutos.
 *
 * Regra: um artigo só aparece às utilizadoras depois de revisto pela nutricionista (ou pela
 * profissional indicada). Para publicar, preencher `reviewed` com o nome e a data da revisão.
 * Até lá, só a administração vê o artigo, marcado como rascunho.
 *
 * Formato do texto: parágrafos separados por uma linha em branco, "## " para subtítulos,
 * "- " para listas e **negrito**. Nunca recomendar medicamentos, doses de suplementos ou THS.
 */
import type { Localized } from "@/i18n/locales";

export type LearnTopic = "hot_flashes" | "night_sweats" | "insomnia" | "anxiety" | "brain_fog" | "weight" | "strength" | "general";

export interface Article {
  slug: string;
  /** Sintomas e objetivos a que o artigo está ligado (para a "leitura da semana"). */
  topics: LearnTopic[];
  minutes: number;
  /** Português obrigatório; nos outros idiomas o artigo só aparece quando estiver traduzido. */
  title: Localized;
  summary: Localized;
  body: Localized;
  /** Áudio do artigo (https). Ainda sem gravações. */
  audioUrl: string | null;
  /** Revisão profissional: sem isto, o artigo é um rascunho. */
  reviewed: { by: string; date: string } | null;
}

export const ARTICLES: Article[] = [
  {
    slug: "o-que-e-a-perimenopausa",
    topics: ["general"],
    minutes: 3,
    audioUrl: null,
    reviewed: null,
    title: { "pt-PT": "O que é a perimenopausa", "pt-BR": "O que é a perimenopausa" },
    summary: {
      "pt-PT": "A fase de transição antes da última menstruação: porque acontece, quanto tempo dura e o que é normal sentir.",
      "pt-BR": "A fase de transição antes da última menstruação: por que acontece, quanto tempo dura e o que é normal sentir.",
    },
    body: {
      "pt-PT": `A perimenopausa é a fase de transição que antecede a menopausa. Começa muitas vezes depois dos 40 anos, por vezes um pouco antes, e pode durar desde alguns meses até vários anos. Em média, são cerca de quatro anos.

## O que se passa no corpo

Os ovários vão produzindo estrogénio e progesterona de forma cada vez mais irregular. Não é uma descida suave: há meses com valores altos e meses com valores baixos. É por isso que os sintomas aparecem e desaparecem, e que dois meses seguidos podem ser tão diferentes.

## Sinais frequentes

- Ciclos menstruais mais curtos, mais longos ou falhados
- Afrontamentos e suores noturnos
- Sono mais leve ou acordar a meio da noite
- Alterações de humor, irritabilidade ou ansiedade
- Dificuldade de concentração ou falhas de memória
- Mudanças no peso e na forma do corpo

Nem todas as mulheres sentem tudo isto. Algumas quase não dão por nada; outras sentem muito.

## Quando é a menopausa

Fala-se de menopausa quando passam **12 meses seguidos sem menstruação**. Em Portugal e no Brasil, a idade média ronda os 50 anos. Depois disso, entra-se na pós-menopausa.

## Coisas que vale a pena saber

Na perimenopausa ainda é possível engravidar. Se não queres engravidar, fala com o teu médico sobre a contraceção até à menopausa.

Fala com o teu médico se tiveres hemorragias muito abundantes, sangramento entre menstruações, sangramento depois de 12 meses sem menstruação, ou se os sintomas estiverem a afetar o teu dia a dia. Há várias formas de ajuda e não tens de aguentar sozinha.

## O que podes fazer já

Registar como te sentes durante algumas semanas ajuda a perceber padrões e a levar informação concreta à consulta. Alimentação com proteína suficiente, treino de força e um sono cuidado fazem diferença nesta fase.`,
      "pt-BR": `A perimenopausa é a fase de transição que antecede a menopausa. Muitas vezes começa depois dos 40 anos, às vezes um pouco antes, e pode durar de alguns meses a vários anos. Em média, são cerca de quatro anos.

## O que acontece no corpo

Os ovários passam a produzir estrogênio e progesterona de forma cada vez mais irregular. Não é uma queda suave: há meses com níveis altos e meses com níveis baixos. É por isso que os sintomas aparecem e somem, e que dois meses seguidos podem ser tão diferentes.

## Sinais frequentes

- Ciclos menstruais mais curtos, mais longos ou falhados
- Fogachos e suores noturnos
- Sono mais leve ou acordar no meio da noite
- Mudanças de humor, irritação ou ansiedade
- Dificuldade de concentração ou falhas de memória
- Mudanças no peso e no formato do corpo

Nem todas as mulheres sentem tudo isso. Algumas quase não percebem nada; outras sentem muito.

## Quando é a menopausa

Fala-se de menopausa quando se passam **12 meses seguidos sem menstruação**. No Brasil e em Portugal, a idade média fica por volta dos 50 anos. Depois disso, começa a pós-menopausa.

## O que vale a pena saber

Na perimenopausa ainda é possível engravidar. Se você não quer engravidar, converse com o seu médico sobre contracepção até a menopausa.

Converse com o seu médico se tiver sangramentos muito intensos, sangramento entre as menstruações, sangramento depois de 12 meses sem menstruação, ou se os sintomas estiverem atrapalhando o seu dia a dia. Existem várias formas de ajuda e você não precisa aguentar sozinha.

## O que você pode fazer agora

Registrar como você se sente durante algumas semanas ajuda a perceber padrões e a levar informação concreta para a consulta. Alimentação com proteína suficiente, treino de força e um sono bem cuidado fazem diferença nesta fase.`,
    },
  },
  {
    slug: "porque-engordamos-na-barriga",
    topics: ["weight", "strength"],
    minutes: 3,
    audioUrl: null,
    reviewed: null,
    title: { "pt-PT": "Porque engordamos na barriga", "pt-BR": "Por que engordamos na barriga" },
    summary: {
      "pt-PT": "Não é falta de força de vontade. O que muda nas hormonas e nos músculos, e o que ajuda de verdade.",
      "pt-BR": "Não é falta de força de vontade. O que muda nos hormônios e nos músculos, e o que ajuda de verdade.",
    },
    body: {
      "pt-PT": `Muitas mulheres notam que, nesta fase, a gordura passa a acumular-se mais na barriga, mesmo sem grandes mudanças no que comem. Não é falta de força de vontade. Há razões concretas.

## O que muda

- **Hormonas:** com menos estrogénio, o corpo tende a guardar gordura na zona abdominal em vez de nas ancas e nas coxas.
- **Músculo:** a partir dos 40 anos perde-se massa muscular todos os anos se não for treinada. Menos músculo significa gastar menos energia em repouso.
- **Sono:** dormir mal aumenta a fome e a vontade de alimentos mais doces no dia seguinte.
- **Rotina:** cansaço e dores tornam o dia a dia menos ativo, quase sem darmos por isso.

## Porque é que a barriga importa

A gordura à volta dos órgãos está ligada a mais risco cardiovascular e de diabetes. Por isso, a medida da cintura pode ser um bom indicador de saúde. Serve para acompanhar, nunca para te julgares.

## O que ajuda de verdade

- **Proteína em todas as refeições**, para proteger o músculo e ajudar a saciedade.
- **Treino de força duas a três vezes por semana.** É o que mais ajuda a manter o músculo, e também protege os ossos.
- **Caminhar todos os dias**, mesmo que pouco.
- **Fibra** (legumes, fruta, leguminosas, cereais integrais), que ajuda a saciedade e o intestino.
- **Menos álcool**, que acrescenta energia e piora o sono e os afrontamentos.
- **Dormir melhor**, sempre que possível.

## O que não ajuda

Dietas muito restritivas fazem perder músculo, deixam-te com mais fome e cansaço, e o peso costuma voltar. Na NutriPhase, as metas nunca descem abaixo das 1.300 kcal por dia, e a proteína está sempre protegida.

As mudanças notam-se ao fim de semanas, não de dias. Pequenos hábitos repetidos valem mais do que planos perfeitos que não se aguentam.`,
      "pt-BR": `Muitas mulheres percebem que, nesta fase, a gordura passa a se acumular mais na barriga, mesmo sem grandes mudanças no que comem. Não é falta de força de vontade. Existem razões concretas.

## O que muda

- **Hormônios:** com menos estrogênio, o corpo tende a guardar gordura na região abdominal em vez de nos quadris e nas coxas.
- **Músculo:** a partir dos 40 anos, perde-se massa muscular todo ano se ela não for treinada. Menos músculo significa gastar menos energia em repouso.
- **Sono:** dormir mal aumenta a fome e a vontade de comer doces no dia seguinte.
- **Rotina:** cansaço e dores deixam o dia a dia menos ativo, quase sem a gente perceber.

## Por que a barriga importa

A gordura ao redor dos órgãos está ligada a mais risco cardiovascular e de diabetes. Por isso, a medida da cintura pode ser um bom indicador de saúde. Serve para acompanhar, nunca para você se julgar.

## O que ajuda de verdade

- **Proteína em todas as refeições**, para proteger o músculo e ajudar na saciedade.
- **Treino de força duas a três vezes por semana.** É o que mais ajuda a manter o músculo, e também protege os ossos.
- **Caminhar todos os dias**, mesmo que pouco.
- **Fibra** (legumes, frutas, leguminosas, cereais integrais), que ajuda na saciedade e no intestino.
- **Menos álcool**, que acrescenta energia e piora o sono e os fogachos.
- **Dormir melhor**, sempre que possível.

## O que não ajuda

Dietas muito restritivas fazem perder músculo, deixam você com mais fome e cansaço, e o peso costuma voltar. Na NutriPhase, as metas nunca ficam abaixo de 1.300 kcal por dia, e a proteína está sempre protegida.

As mudanças aparecem depois de semanas, não de dias. Pequenos hábitos repetidos valem mais do que planos perfeitos que ninguém consegue manter.`,
    },
  },
  {
    slug: "proteina-depois-dos-40",
    topics: ["strength", "weight"],
    minutes: 3,
    audioUrl: null,
    reviewed: null,
    title: { "pt-PT": "Proteína depois dos 40", "pt-BR": "Proteína depois dos 40" },
    summary: {
      "pt-PT": "Quanto precisas, porque importa para os músculos e os ossos, e como chegar lá sem complicar.",
      "pt-BR": "Quanto você precisa, por que importa para os músculos e os ossos, e como chegar lá sem complicar.",
    },
    body: {
      "pt-PT": `Depois dos 40 anos, o corpo aproveita a proteína de forma menos eficiente e, com menos estrogénio, a perda de músculo acelera. Comer proteína suficiente é uma das formas mais simples de proteger os músculos, os ossos e a energia do dia a dia.

## Quanto precisas

Para mulheres nesta fase, as recomendações mais recentes apontam para cerca de **1,2 a 1,6 g de proteína por quilo de peso por dia**. É com base nisto que a NutriPhase calcula a tua meta. Para uma mulher com 70 kg, são cerca de 85 a 110 g por dia.

## Distribuir ao longo do dia

O músculo aproveita melhor a proteína quando ela vem repartida. Uma boa referência é ter **20 a 30 g em cada refeição principal**, em vez de quase tudo ao jantar. O pequeno-almoço é onde costuma faltar mais.

## Onde a encontrar

- Ovos (2 ovos têm cerca de 12 g)
- Iogurte grego natural ou skyr (cerca de 10 a 15 g por iogurte)
- Queijo fresco e requeijão
- Peixe, incluindo conservas como sardinha e atum
- Carne de aves e carnes magras
- Leguminosas: grão, feijão, lentilhas, ervilhas
- Tofu e bebida de soja

## Ideias simples

- Juntar um iogurte grego ou um ovo ao pequeno-almoço
- Acrescentar grão ou feijão à sopa ou à salada
- Ter uma lata de atum ou sardinha para dias sem tempo
- Num lanche, queijo fresco com fruta

## E o treino?

A proteína funciona melhor quando o músculo tem razões para a usar. Juntar proteína suficiente com treino de força é a combinação com mais impacto nesta fase.

Se tens doença renal ou outra condição em que te tenham pedido para controlar a proteína, fala com o teu médico antes de mudar a alimentação.`,
      "pt-BR": `Depois dos 40 anos, o corpo aproveita a proteína de forma menos eficiente e, com menos estrogênio, a perda de músculo acelera. Comer proteína suficiente é uma das formas mais simples de proteger os músculos, os ossos e a energia do dia a dia.

## Quanto você precisa

Para mulheres nesta fase, as recomendações mais recentes indicam cerca de **1,2 a 1,6 g de proteína por quilo de peso por dia**. É com base nisso que a NutriPhase calcula a sua meta. Para uma mulher com 70 kg, são cerca de 85 a 110 g por dia.

## Distribuir ao longo do dia

O músculo aproveita melhor a proteína quando ela vem dividida. Uma boa referência é ter **20 a 30 g em cada refeição principal**, em vez de quase tudo no jantar. O café da manhã é onde costuma faltar mais.

## Onde encontrar

- Ovos (2 ovos têm cerca de 12 g)
- Iogurte grego natural ou skyr (cerca de 10 a 15 g por pote)
- Queijo cottage, ricota e queijo minas frescal
- Peixe, incluindo conservas como sardinha e atum
- Frango e carnes magras
- Leguminosas: grão-de-bico, feijão, lentilha, ervilha
- Tofu e bebida de soja

## Ideias simples

- Juntar um iogurte grego ou um ovo ao café da manhã
- Acrescentar grão-de-bico ou feijão à sopa ou à salada
- Ter uma lata de atum ou sardinha para os dias corridos
- No lanche, queijo branco com fruta

## E o treino?

A proteína funciona melhor quando o músculo tem motivo para usá-la. Juntar proteína suficiente com treino de força é a combinação de maior impacto nesta fase.

Se você tem doença renal ou outra condição em que pediram para controlar a proteína, converse com o seu médico antes de mudar a alimentação.`,
    },
  },
  {
    slug: "afrontamentos-o-que-pode-ajudar",
    topics: ["hot_flashes", "night_sweats"],
    minutes: 3,
    audioUrl: null,
    reviewed: null,
    title: { "pt-PT": "Afrontamentos: o que pode ajudar", "pt-BR": "Fogachos: o que pode ajudar" },
    summary: {
      "pt-PT": "Porque acontecem, como descobrir o que os piora em ti e o que costuma aliviar.",
      "pt-BR": "Por que acontecem, como descobrir o que piora no seu caso e o que costuma aliviar.",
    },
    body: {
      "pt-PT": `Os afrontamentos são ondas de calor súbitas, muitas vezes na cara, no pescoço e no peito, que podem vir com suor, coração acelerado e, a seguir, frio. Durante a noite chamam-se suores noturnos. São dos sintomas mais comuns desta fase.

## Porque acontecem

Com as variações de estrogénio, o "termóstato" do cérebro fica mais sensível. Pequenas subidas de temperatura que antes passavam despercebidas fazem agora o corpo reagir como se estivesse com demasiado calor.

## Descobre os teus gatilhos

Os gatilhos variam de mulher para mulher. Os mais comuns são:

- Álcool, sobretudo à noite
- Cafeína
- Comida muito picante ou muito quente
- Ambientes abafados e roupa quente
- Ansiedade e pressa

A melhor forma de saber o que te afeta a ti é registar durante algumas semanas. Na NutriPhase, as "ligações descobertas" mostram padrões nos teus registos, por exemplo, se tens mais afrontamentos nos dias a seguir a beber álcool.

## O que costuma aliviar

- **Roupa em camadas**, para tirar quando o calor chega
- **Quarto fresco** e roupa de cama leve
- **Um copo de água fresca** e uma ventoinha à mão
- **Respiração lenta e ritmada** quando sentes o calor a começar: inspirar contando até 5, expirar contando até 5, durante alguns minutos
- **Movimento regular**, como caminhar todos os dias
- **Menos álcool**, se notares que piora

Alguns alimentos com soja têm fitoestrogénios. Os estudos mostram resultados mistos e, quando há efeito, é modesto. Se gostas, podem fazer parte de uma alimentação variada.

## Quando falar com o médico

Se os afrontamentos te acordam muitas vezes ou estão a afetar o teu dia, fala com o teu médico. Há tratamentos eficazes, hormonais e não hormonais, e a decisão deve ser tomada em conjunto, de acordo com a tua história de saúde.`,
      "pt-BR": `Os fogachos são ondas de calor repentinas, muitas vezes no rosto, no pescoço e no peito, que podem vir com suor, coração acelerado e, depois, frio. À noite, chamam-se suores noturnos. Estão entre os sintomas mais comuns desta fase.

## Por que acontecem

Com as variações de estrogênio, o "termostato" do cérebro fica mais sensível. Pequenas subidas de temperatura que antes passavam despercebidas agora fazem o corpo reagir como se estivesse com calor demais.

## Descubra os seus gatilhos

Os gatilhos variam de mulher para mulher. Os mais comuns são:

- Álcool, principalmente à noite
- Cafeína
- Comida muito apimentada ou muito quente
- Ambientes abafados e roupa quente
- Ansiedade e pressa

A melhor forma de saber o que afeta você é registrar durante algumas semanas. Na NutriPhase, as "ligações descobertas" mostram padrões nos seus registros, por exemplo, se você tem mais fogachos nos dias seguintes a beber álcool.

## O que costuma aliviar

- **Roupa em camadas**, para tirar quando o calor chega
- **Quarto fresco** e roupa de cama leve
- **Um copo de água fresca** e um ventilador por perto
- **Respiração lenta e ritmada** quando sentir o calor começando: inspirar contando até 5, expirar contando até 5, por alguns minutos
- **Movimento regular**, como caminhar todos os dias
- **Menos álcool**, se você perceber que piora

Alguns alimentos com soja têm fitoestrogênios. Os estudos mostram resultados mistos e, quando há efeito, ele é modesto. Se você gosta, podem fazer parte de uma alimentação variada.

## Quando conversar com o médico

Se os fogachos acordam você muitas vezes ou estão atrapalhando o seu dia, converse com o seu médico. Existem tratamentos eficazes, hormonais e não hormonais, e a decisão deve ser tomada em conjunto, de acordo com a sua história de saúde.`,
    },
  },
  {
    slug: "sono-e-hormonas",
    topics: ["insomnia", "night_sweats", "anxiety", "brain_fog"],
    minutes: 3,
    audioUrl: null,
    reviewed: null,
    title: { "pt-PT": "Sono e hormonas", "pt-BR": "Sono e hormônios" },
    summary: {
      "pt-PT": "Porque o sono muda nesta fase e os hábitos que mais ajudam a dormir melhor.",
      "pt-BR": "Por que o sono muda nesta fase e os hábitos que mais ajudam a dormir melhor.",
    },
    body: {
      "pt-PT": `Acordar às três da manhã e não voltar a adormecer é uma das queixas mais comuns nesta fase. Não é imaginação: as hormonas mexem mesmo com o sono.

## O que muda

- A **progesterona** tem um efeito calmante. Quando desce, o sono fica mais leve.
- O **estrogénio** ajuda a regular a temperatura. Com as suas variações, vêm os suores noturnos, que acordam.
- A ansiedade e os pensamentos acelerados tornam-se mais frequentes à noite.
- Depois da menopausa, a apneia do sono fica mais comum. Se ressonas alto, se alguém repara que paras de respirar, ou se acordas muito cansada mesmo depois de dormir, fala com o teu médico.

## Hábitos que ajudam

- **Horários regulares** para deitar e levantar, também ao fim de semana
- **Luz natural de manhã**, nem que sejam 10 minutos à janela ou na rua
- **Quarto fresco, escuro e silencioso**, com roupa de cama leve
- **Cafeína só até ao início da tarde**
- **Menos álcool**: ajuda a adormecer, mas faz acordar mais vezes e piora os suores
- **Jantar leve, duas a três horas antes de deitar**
- **Ecrãs de lado** na última meia hora, com luz baixa
- **Movimento durante o dia**, de preferência não muito perto da hora de deitar

## Se acordares a meio da noite

Respira devagar e evita olhar para as horas. Se passarem uns 20 minutos e continuares acordada, levanta-te, vai para outra divisão com luz baixa e faz algo calmo até teres sono. Voltar para a cama só com sono ajuda o corpo a associar a cama a dormir.

## Quando pedir ajuda

Se dormes mal na maior parte das noites há mais de três meses, fala com o teu médico. A terapia cognitivo-comportamental para a insónia é um tratamento eficaz e existem outras opções, de acordo com a tua situação.`,
      "pt-BR": `Acordar às três da manhã e não conseguir voltar a dormir é uma das queixas mais comuns nesta fase. Não é impressão: os hormônios mexem mesmo com o sono.

## O que muda

- A **progesterona** tem um efeito calmante. Quando ela cai, o sono fica mais leve.
- O **estrogênio** ajuda a regular a temperatura. Com as variações dele, vêm os suores noturnos, que acordam.
- A ansiedade e os pensamentos acelerados ficam mais frequentes à noite.
- Depois da menopausa, a apneia do sono fica mais comum. Se você ronca alto, se alguém percebe que você para de respirar, ou se acorda muito cansada mesmo depois de dormir, converse com o seu médico.

## Hábitos que ajudam

- **Horários regulares** para deitar e levantar, também no fim de semana
- **Luz natural de manhã**, nem que sejam 10 minutos na janela ou na rua
- **Quarto fresco, escuro e silencioso**, com roupa de cama leve
- **Cafeína só até o começo da tarde**
- **Menos álcool**: ajuda a pegar no sono, mas faz acordar mais vezes e piora os suores
- **Jantar leve, duas a três horas antes de deitar**
- **Telas de lado** na última meia hora, com luz baixa
- **Movimento durante o dia**, de preferência não muito perto da hora de dormir

## Se você acordar no meio da noite

Respire devagar e evite olhar as horas. Se passarem uns 20 minutos e você continuar acordada, levante-se, vá para outro cômodo com luz baixa e faça algo calmo até sentir sono. Voltar para a cama só com sono ajuda o corpo a associar a cama a dormir.

## Quando pedir ajuda

Se você dorme mal na maior parte das noites há mais de três meses, converse com o seu médico. A terapia cognitivo-comportamental para insônia é um tratamento eficaz e existem outras opções, de acordo com a sua situação.`,
    },
  },
  {
    slug: "falar-com-o-medico-sobre-ths",
    topics: ["hot_flashes", "night_sweats", "general"],
    minutes: 3,
    audioUrl: null,
    reviewed: null,
    title: { "pt-PT": "Como falar com o teu médico sobre THS", "pt-BR": "Como conversar com o seu médico sobre TRH" },
    summary: {
      "pt-PT": "O que é a terapêutica hormonal de substituição e como preparar a consulta para decidir em conjunto.",
      "pt-BR": "O que é a terapia de reposição hormonal e como preparar a consulta para decidir em conjunto.",
    },
    body: {
      "pt-PT": `A terapêutica hormonal de substituição (THS) é um dos tratamentos possíveis para os sintomas da perimenopausa e da menopausa. A NutriPhase não recomenda nem desaconselha a THS: é uma decisão tua, tomada com o teu médico. Este texto ajuda-te a preparar essa conversa.

## O que é

A THS repõe parte das hormonas que os ovários deixam de produzir, sobretudo o estrogénio. Quem ainda tem útero faz normalmente também um progestagénio, para proteger o útero. Pode ser em comprimidos, adesivos, gel ou outras formas, e há também tratamentos locais para a secura vaginal.

## Benefícios e riscos

A THS pode aliviar afrontamentos, suores noturnos, problemas de sono e secura vaginal, e ajuda a proteger os ossos. Os riscos dependem de muitos fatores, como a idade, o tempo desde a última menstruação, o tipo de tratamento e a tua história de saúde (por exemplo, cancro da mama, coágulos, AVC ou doença do fígado). Por isso, a resposta certa é diferente de mulher para mulher.

## Antes da consulta

- Escreve os sintomas que tens, há quanto tempo, e como afetam o teu dia
- Anota a data da tua última menstruação
- Faz uma lista dos medicamentos e suplementos que tomas
- Lembra-te da história de saúde da tua família (cancro, doença cardíaca, osteoporose)
- Leva o resumo em PDF da NutriPhase, com os teus registos dos últimos meses

## Perguntas que podes fazer

- A THS é uma opção para mim? Porquê?
- Que benefícios posso esperar e em quanto tempo?
- Que riscos se aplicam ao meu caso?
- Que forma de tratamento seria mais indicada?
- Durante quanto tempo, e como vamos acompanhar?
- Se não for para mim, que alternativas existem?

## Se ainda tiveres dúvidas

Podes pedir tempo para pensar ou uma segunda opinião. Existem também tratamentos não hormonais para alguns sintomas. O importante é sentires que foste ouvida e que a decisão foi tomada contigo.`,
      "pt-BR": `A terapia de reposição hormonal (TRH) é um dos tratamentos possíveis para os sintomas da perimenopausa e da menopausa. A NutriPhase não recomenda nem desaconselha a TRH: é uma decisão sua, tomada com o seu médico. Este texto ajuda você a se preparar para essa conversa.

## O que é

A TRH repõe parte dos hormônios que os ovários deixam de produzir, principalmente o estrogênio. Quem ainda tem útero normalmente também usa um progestagênio, para proteger o útero. Pode ser em comprimidos, adesivos, gel ou outras formas, e também existem tratamentos locais para o ressecamento vaginal.

## Benefícios e riscos

A TRH pode aliviar fogachos, suores noturnos, problemas de sono e ressecamento vaginal, e ajuda a proteger os ossos. Os riscos dependem de muitos fatores, como a idade, o tempo desde a última menstruação, o tipo de tratamento e a sua história de saúde (por exemplo, câncer de mama, coágulos, AVC ou doença no fígado). Por isso, a resposta certa é diferente para cada mulher.

## Antes da consulta

- Escreva os sintomas que você tem, há quanto tempo, e como afetam o seu dia
- Anote a data da sua última menstruação
- Faça uma lista dos remédios e suplementos que você usa
- Lembre-se da história de saúde da sua família (câncer, doença cardíaca, osteoporose)
- Leve o resumo em PDF da NutriPhase, com os seus registros dos últimos meses

## Perguntas que você pode fazer

- A TRH é uma opção para mim? Por quê?
- Que benefícios posso esperar e em quanto tempo?
- Que riscos se aplicam ao meu caso?
- Que forma de tratamento seria mais indicada?
- Por quanto tempo, e como vamos acompanhar?
- Se não for para mim, que alternativas existem?

## Se ainda tiver dúvidas

Você pode pedir um tempo para pensar ou uma segunda opinião. Também existem tratamentos não hormonais para alguns sintomas. O importante é você sentir que foi ouvida e que a decisão foi tomada com você.`,
    },
  },
];
