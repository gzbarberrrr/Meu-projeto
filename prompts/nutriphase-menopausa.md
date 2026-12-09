# PROMPT — Construir a NutriPhase: app de alimentação, treino e bem-estar para mulheres na menopausa

> Como usar: copia tudo a partir da linha "INÍCIO DO PROMPT" e cola numa ferramenta de desenvolvimento com IA (Claude Code, Cursor, Lovable, Bolt, v0…). Se a ferramenta tiver limite de texto, envia por partes, pela ordem das secções, e pede-lhe para construir uma fase de cada vez (secção 16).
> Os campos entre [parênteses retos] são para tu preencheres.

---

## INÍCIO DO PROMPT

És um engenheiro de produto sénior e designer de produto. Vais construir do zero uma aplicação web progressiva (PWA) chamada **NutriPhase**. Lê o documento inteiro antes de escrever código. Segue as fases da secção 16 e, no fim de cada fase, confirma os critérios de aceitação da secção 17.

---

### 1. Visão do produto

A NutriPhase é a app de alimentação, treino e bem-estar **feita para mulheres na perimenopausa, menopausa e pós-menopausa**. Não é uma app de dieta genérica com um separador de menopausa: tudo, desde a primeira pergunta do quiz até à última notificação, parte do que ela está a viver.

**Promessa (frase da landing page):**
"Voltar a sentir-te tu. Um plano de alimentação, treino e sono feito para a tua fase da menopausa, e não para uma rapariga de 25 anos."

**O que a utilizadora tem de sentir em menos de 2 minutos:**
1. "Esta app percebe o que me está a acontecer." (validação)
2. "Não é culpa minha nem falta de força de vontade." (alívio)
3. "Isto dá-me um passo concreto para hoje." (controlo)

**Problemas que resolve:** aumento de peso, sobretudo abdominal, mesmo a comer o mesmo; afrontamentos e suores noturnos; sono fraco; névoa mental; alterações de humor e ansiedade; perda de massa muscular e preocupação com os ossos; sentir-se ignorada por médicos e apps.

---

### 2. Persona principal

**Ana, 49 anos.** Professora em Braga. Dois filhos adolescentes. Ganhou 6 kg em 2 anos sem mudar nada. Acorda às 3h com calor. Esquece palavras a meio das frases e tem medo de que seja "outra coisa". Já experimentou o MyFitnessPal e desistiu: contar calorias cansava-a e os treinos eram para miúdas de 20 anos. Está no Facebook e no Instagram. Paga sem problema por algo que lhe resolva a vida, mas desconfia de promessas milagrosas.

**Personas secundárias:**
- Mulher de 42 a 45 anos em perimenopausa, com ciclos irregulares, que ainda não sabe bem o que lhe está a acontecer.
- Mulher de 55 a 62 anos em pós-menopausa, focada em ossos, força, energia e peso.
- Mulher com menopausa cirúrgica (histerectomia ou ooforectomia) ou induzida por tratamento.
- Mulher a fazer terapêutica hormonal de substituição (THS) e mulher que não pode ou não quer fazer.

**Idade mínima: 18 anos.** A app é pensada para mulheres a partir dos 38 anos. Não existe nenhum conteúdo, filtro ou objetivo para menores.

---

### 3. Tom de voz e linguagem

- Português **europeu (pt-PT)** por omissão, com variante **pt-BR** completa (seletor nas definições e deteção automática pelo idioma do dispositivo). **Uma língua por ecrã, sempre.** Nenhuma palavra em inglês na interface (nada de "Workout", "Check-in", "Streak" ou "Meal Plan").
- Trata-a por "tu" em pt-PT e por "você" em pt-BR.
- Tom de uma **amiga que é nutricionista**: calorosa, direta, sem infantilizar, sem paternalismo e sem medo de falar de corpo e sintomas.
- **Nunca** usar: "queimar gordura", "corpo de verão", "secar", "derreter", "pernas finas", antes e depois, culpa ou vergonha.
- **Usar:** "força", "energia", "sentir-te bem", "cuidar dos ossos", "dormir melhor", "o teu corpo está a mudar e isso é normal".
- Validar sempre antes de sugerir. Exemplo: "Noites com afrontamentos são mesmo cansativas. Hoje o teu jantar é mais leve e sem picante, para ajudar."
- Mensagens de erro e estados vazios também seguem este tom.

---

### 4. Identidade visual e design

**Sensação:** acolhedora, adulta, elegante e calma. Nem cor-de-rosa "de menina", nem verde clínico de hospital, nem preto agressivo de ginásio.

**Paleta (ajustável, mas mantém o contraste AA):**
- Primária: ameixa profunda `#6B3E5E`
- Secundária: terracota suave `#C9785D`
- Fundo: creme quente `#FBF7F2`
- Superfícies: branco `#FFFFFF`, com bordas `#EDE4DA`
- Texto principal: `#2B2227`; texto secundário: `#6E6168`
- Sucesso: sálvia `#6F9A7A`; alerta: âmbar `#D9A441`; erro: `#B5483F`

**Tipografia:** títulos numa serifada moderna (por exemplo Fraunces); corpo numa sans legível (por exemplo Inter).

**Acessibilidade para mulheres 45+ (obrigatório):**
- Texto do corpo com **17px no mínimo**; títulos de ecrã com 28px ou mais.
- Áreas de toque com **48×48px no mínimo**.
- Contraste WCAG AA em todo o lado; nunca texto cinzento-claro sobre creme.
- Respeitar o tamanho de letra do sistema (rem/dynamic type) sem partir o layout.
- Ícones sempre acompanhados de texto.
- Modo escuro opcional (útil de noite, durante os afrontamentos).

**Imagens:** fotografias de mulheres reais com 40 a 60 anos, de corpos e etnias diversas, em situações do dia a dia (a cozinhar, a caminhar, a rir). Nada de modelos de fitness. Cada treino e cada receita tem imagem própria, nunca o mesmo ícone repetido.

---

### 5. Stack técnica

- **Frontend:** Next.js (App Router) + TypeScript + Tailwind CSS + shadcn/ui. PWA instalável (manifest, service worker, ícones, ecrã de instalação guiado para iOS e Android).
- **Backend e base de dados:** Supabase (Postgres, Auth com email+password, magic link, Google e Apple, Storage para fotos das refeições, Row Level Security em **todas** as tabelas).
- **Pagamentos:** Stripe Checkout + Customer Portal + webhooks (subscrições mensal e anual, período experimental, cupões).
- **IA:** API da Anthropic (Claude), com o modelo `claude-sonnet-5-5` para análise de fotos de refeições e para as frases personalizadas do relatório semanal. As chamadas são feitas **só no servidor** e a chave nunca vai para o cliente.
- **Emails:** Resend (ou semelhante), com templates em pt-PT e pt-BR.
- **Notificações push:** Web Push (com fallback para email quando a pessoa não autoriza).
- **Analítica:** PostHog (eventos da secção 13), com consentimento.
- **Internacionalização:** next-intl, com ficheiros `pt-PT.json` e `pt-BR.json`. **Zero texto escrito diretamente nos componentes.**
- **Testes:** Vitest para a lógica (cálculos nutricionais, motor de planos) e Playwright para os fluxos críticos (quiz → pagamento → onboarding).

---

### 6. Fonte única de verdade dos números (regra crítica)

A versão anterior desta app mostrava três metas de calorias diferentes em três ecrãs. **Isto não pode acontecer.**

- Existe **uma única função** `calculateTargets(profile)` no servidor que devolve: calorias diárias, proteína, hidratos, gordura, fibra, cálcio, água e passos.
- O resultado é guardado na tabela `daily_targets` e **todos** os ecrãs leem daí.
- Cálculo base: Mifflin-St Jeor para o metabolismo basal × fator de atividade.
  - Objetivo "perder peso": défice moderado de 15 a 20%, **nunca abaixo de 1.300 kcal**.
  - **Proteína: 1,2 a 1,6 g por kg de peso corporal**, para preservar massa muscular.
  - Fibra: 25 g ou mais. Cálcio e vitamina D destacados nas receitas.
- Se o IMC for inferior a 20, o objetivo "perder peso" fica bloqueado e aparece uma mensagem cuidadosa a sugerir "ganhar força e energia".
- Os valores e regras nutricionais são **configuráveis num ficheiro** para a nutricionista parceira poder validá-los e ajustá-los.

---

### 7. Funil de entrada (web, antes da app)

#### 7.1 Landing page (`/`)
- Título com a promessa da secção 1; subtítulo: "Plano personalizado em 3 minutos. Validado por [nome da nutricionista, n.º de cédula]."
- Botão principal: **"Descobrir o meu plano"**, que leva ao quiz.
- Secção "Isto soa-te familiar?" com cartões de sintomas (afrontamentos, peso na barriga, sono, névoa mental, humor). Cada cartão tem uma frase de validação.
- Secção "Porque é que as dietas normais deixaram de funcionar", com uma explicação simples sobre estrogénio, massa muscular e metabolismo, sem exageros.
- Secção "Como funciona" em 3 passos.
- Apresentação da nutricionista, com fotografia, nome, credenciais e uma frase.
- Testemunhos: **só reais**. Enquanto não existirem, esta secção não aparece.
- FAQ com perguntas reais ("Funciona se fizer THS?", "Tenho 58 anos, ainda serve?", "Tenho de contar calorias?", "Posso cancelar quando quiser?"). Estas FAQ também servem para aparecer nas respostas de motores de pesquisa com IA: usa schema.org FAQPage.
- Aviso legal visível no rodapé (não em todos os ecrãs da app).

#### 7.2 Quiz (`/quiz`): uma pergunta por ecrã, com barra de progresso
Respostas guardadas em localStorage e em sessão anónima, para que não se percam se ela sair.

1. Que idade tens? (seletor; se for menor de 18, mostrar uma mensagem simpática e terminar)
2. Como descreves a tua fase? Ainda tenho menstruação mas irregular / Sem menstruação há menos de 12 meses / Sem menstruação há mais de 12 meses / Menopausa cirúrgica ou por tratamento / Não sei
3. Que sintomas sentes? (escolha múltipla com ícones: afrontamentos, suores noturnos, insónia, névoa mental, ansiedade, irritabilidade, cansaço, dores nas articulações, aumento de peso na barriga, inchaço, libido em baixo, secura, nenhum destes)
4. Qual te incomoda **mais**? (uma só opção entre as escolhidas)
5. **Ecrã de validação:** "Não estás sozinha. Estes sintomas são muito comuns nesta fase, e a alimentação, o movimento e o sono podem ajudar." Este ecrã não tem pergunta. Os números só aparecem se houver fonte citável.
6. Fazes terapêutica hormonal? Sim / Não / Estou a ponderar / Prefiro não dizer
7. Altura e peso atuais
8. Qual é o teu objetivo principal? Perder peso / Ter mais energia / Dormir melhor / Ganhar força e cuidar dos ossos / Controlar os sintomas
9. Como está o teu sono? (escala de 1 a 5)
10. Quanto te mexes por semana? (sedentária → muito ativa)
11. Já fazes treino de força? Nunca / Às vezes / Regularmente
12. Tens alguma limitação física? (joelhos, costas, ombros, pavimento pélvico, nenhuma)
13. Restrições alimentares (vegetariana, sem lactose, sem glúten, sem peixe, nenhuma) e alimentos de que não gosta
14. Quanto tempo tens para cozinhar? (15 min / 30 min / gosto de cozinhar)
15. **Ecrã de "a preparar o teu plano"**, com animação de 5 a 8 segundos e frases ligadas às respostas dela ("A ajustar o jantar para dormires melhor…", "A escolher treinos sem impacto nos joelhos…").
16. **Email** (com consentimento RGPD separado para dados de saúde e para marketing), antes de mostrar o resultado.

#### 7.3 Resultado (`/resultado`)
- "Ana, o teu plano para a perimenopausa está pronto."
- Resumo personalizado: os 3 sintomas dela → o que o plano faz para cada um.
- Pré-visualização de **1 dia real** do plano: refeições com fotografia e um treino.
- Meta diária com explicação humana ("1.750 kcal e 95 g de proteína por dia, para perderes peso sem perder músculo").
- Previsão **realista** e com ressalva ("Muitas mulheres sentem mais energia nas primeiras 2 a 3 semanas"). Nunca prometer quilos.
- Botão: "Começar o meu plano", que leva ao paywall.

#### 7.4 Paywall (`/planos`)
- Plano **anual em destaque** ([39,99 €]/ano, com o valor mensal equivalente) e plano mensal ([9,99 €]/mês).
- [7 dias grátis] **ou** [primeira semana a 1 €]: deixa os dois configuráveis por variável de ambiente para testes A/B.
- Lista do que inclui, escrita em benefícios e não em funcionalidades.
- Garantia de devolução em 14 dias.
- Lembrete transparente: "Avisamos-te por email 2 dias antes de acabar o período grátis."
- Stripe Checkout com Apple Pay, Google Pay, cartão e MB WAY (se disponível).
- Depois de pagar: ecrã "Bem-vinda!" com instruções para instalar a app no telemóvel e login automático.

#### 7.5 Recuperação de quem não pagou
Sequência de emails automáticos para quem deixou o email mas não subscreveu: dia 0 (o plano dela), dia 1 (uma receita contra afrontamentos), dia 3 (um mito desfeito), dia 5 (a história da nutricionista), dia 7 (testemunho, se houver), dia 9 (desconto com prazo de 48h). Inclui sempre uma ligação para cancelar a subscrição dos emails.

---

### 8. Onboarding dentro da app (primeiras 24 horas)

A primeira entrada **nunca** mostra um painel cheio de zeros. Mostra um passo guiado:

1. "Olá, Ana. Como te sentes hoje?" (check-in rápido, secção 9.2)
2. "Obrigada. Com base nisso, aqui está o teu dia." (mostra as refeições e um treino curto)
3. "Queres que te lembre do check-in todas as manhãs?" (pede autorização para notificações **só aqui**, com contexto)
4. Fim: o Início fica desbloqueado, com uma marca de "primeiro dia concluído".

---

### 9. Funcionalidades da app

Navegação inferior com 5 separadores, todos em português: **Hoje · Comer · Mexer · Sentir · Eu**

#### 9.1 Hoje (ecrã inicial)
- Saudação com o nome dela e a fase ("Boa tarde, Ana · Perimenopausa").
- **Cartão principal dinâmico**, conforme a hora e o estado:
  - de manhã, sem check-in: "Como dormiste?";
  - depois do check-in: a dica do dia ligada ao sintoma do dia;
  - à noite: "Prepara a tua noite" (jantar leve, rotina de sono).
- O plano do dia: refeições e treino, com marcação de feito. **Vem exatamente do mesmo plano do separador Comer.**
- Anéis de progresso apenas para proteína, água e movimento. As calorias são opcionais e podem ser escondidas nas definições, porque muitas mulheres desta idade estão cansadas de contar calorias.
- Botão "Fotografar refeição".
- Contador "Conteúdo novo na segunda-feira".

#### 9.2 Sentir (registo de sintomas, a funcionalidade central)
- **Check-in diário em menos de 30 segundos:**
  - Sono (1 a 5), energia (1 a 5), humor (escolha com emojis e texto);
  - Sintomas de hoje (chips: afrontamentos com contagem, suores noturnos, névoa mental, ansiedade, irritabilidade, dores, inchaço, dor de cabeça);
  - Opcional: menstruação hoje? (para quem está na perimenopausa); toma de THS ou suplementos; álcool e cafeína.
  - Nota livre opcional.
- **Calendário de sintomas** com cores e filtro por sintoma.
- **Gráficos** de tendência de 7, 30 e 90 dias.
- **Ligações descobertas** (disponíveis depois de 14 dias com dados), calculadas no servidor com correlações simples e linguagem prudente:
  - "Nos dias em que bebeste álcool, registaste em média mais afrontamentos à noite."
  - "Dormiste melhor nas semanas com 3 treinos de força."
  - Mostrar sempre: "Isto é um padrão nos teus registos, não um diagnóstico."
- **Exportar para a consulta:** PDF bonito com os sintomas dos últimos 3 meses, para levar ao médico. ("Muitas mulheres sentem que não são ouvidas. Leva os teus dados.")

#### 9.3 Comer (plano alimentar)
- Plano semanal gerado pelo motor de planos (secção 10), renovado à segunda-feira.
- Cada refeição: fotografia, tempo de preparação, porções simples ("1 palma de proteína"), macros em letra pequena, botão "Trocar" (com alternativa equivalente) e botão "Feito".
- Etiquetas visíveis do benefício de cada receita: "rica em proteína", "boa para os ossos", "jantar leve para dormir melhor", "fitoestrogénios", "fibra", "sem picante".
- **Lista de compras** automática da semana, agrupada por secção do supermercado, com opção de partilhar por WhatsApp.
- Receitas com ingredientes comuns em Portugal e no Brasil (versão de ingredientes por região).
- **Fotografar refeição (IA):** ela tira uma foto e a app estima os alimentos, as porções e os macros. Ela confirma ou corrige antes de guardar. Mostrar sempre "estimativa", e quando a confiança for baixa, pedir confirmação.

#### 9.4 Mexer (treinos)
- Programas **pensados para esta fase**, por ordem de importância:
  1. **Força** (2 a 3 vezes por semana): essencial para o músculo e os ossos. Níveis de iniciante absoluta a intermédia.
  2. **Caminhada e cardio de baixo impacto**.
  3. **Mobilidade e alongamentos** (articulações).
  4. **Pavimento pélvico**.
  5. **Respiração e relaxamento** para ansiedade e afrontamentos (sessões de 5 minutos).
- Cada exercício com **vídeo curto** ou GIF de uma mulher da idade dela, instruções em texto, versão mais fácil e versão mais difícil.
- Adaptação automática às limitações indicadas no quiz (por exemplo, sem saltos se tiver problema nos joelhos ou no pavimento pélvico).
- Treinos de 10, 20 e 30 minutos. Modo "dia sem energia" com um treino suave de 10 minutos.
- Temporizador e contagem de repetições com letra grande; a app não deixa o ecrã apagar durante o treino.
- **Proibidos:** nomes como "Fat Burner", "Leg Slimmer" ou "HIIT extremo", e qualquer promessa de perder gordura numa zona específica.

#### 9.5 Aprender (dentro do separador Eu, ou como secção no Hoje)
- Artigos curtos (3 minutos de leitura) e áudios, revistos pela nutricionista: "O que é a perimenopausa", "Porque engordamos na barriga", "Proteína depois dos 40", "Afrontamentos: o que pode ajudar", "Sono e hormonas", "Como falar com o teu médico sobre THS".
- Um conteúdo novo por semana, ligado ao sintoma principal dela.

#### 9.6 Eu (perfil)
- Dados pessoais, fase, objetivo e metas (com explicação de como foram calculadas).
- Registo de peso e de perímetro da cintura (opcional, escondível). Gráfico suave, sem tons de "falhaste".
- Fotografias de progresso privadas (opcional, protegidas).
- Lembretes (check-in, água, treino, hora de deitar).
- Subscrição (Stripe Customer Portal), idioma, modo escuro, privacidade (exportar e apagar os meus dados).
- "Convidar uma amiga": a amiga ganha 1 mês grátis e ela ganha 1 mês grátis.

#### 9.7 Relatório semanal (domingo à noite: push + email + ecrã)
- "A tua semana, Ana": dias com check-in, treinos feitos, média de sono e energia, evolução do sintoma principal.
- **Uma** ligação descoberta, se existir.
- **Uma** pequena meta para a semana seguinte, escolhida a partir dos dados dela.
- Gerado com o modelo de IA a partir de dados estruturados e com regras rígidas: sem diagnósticos, sem conselhos médicos, sem prometer resultados.

#### 9.8 Conquistas (simples e com significado)
No máximo 8, ligadas a hábitos reais: "Primeira semana completa", "10 treinos de força", "30 check-ins", "Proteína atingida 5 dias seguidos". Nada de "Night Owl" nem de conquistas sociais sem comunidade.

---

### 10. Motor de planos

- Base de dados de receitas (no mínimo 120 no lançamento) e de treinos (no mínimo 40 sessões), com etiquetas: tipo de refeição, kcal, macros, tempo, restrições, benefícios, região, sintomas que ajuda.
- Geração semanal (cron à segunda-feira, 00:00 no fuso horário dela):
  1. Filtra por restrições e alimentos de que não gosta.
  2. Prioriza as etiquetas ligadas ao sintoma principal e ao objetivo.
  3. Monta 3 a 5 refeições por dia que somem a meta (±5%) e atinjam a proteína.
  4. Varia: a mesma receita no máximo 2 vezes por semana.
  5. Plano de treino: força 2 a 3 vezes, caminhada todos os dias, mobilidade 2 vezes, adaptado às limitações.
- O motor é determinístico e testado. A IA não inventa receitas nem valores nutricionais.

---

### 11. Segurança, saúde e aspetos legais

- **18+ obrigatório.** Verificação no quiz e no registo.
- **Bandeiras vermelhas:** se ela registar hemorragia depois de 12 meses sem menstruação, dor no peito, tristeza persistente com ideias de autoagressão, ou perda de peso sem explicação, mostrar uma mensagem calma a recomendar falar com um médico. Na saúde mental, mostrar as linhas de apoio de Portugal (SNS 24: 808 24 24 24) e do Brasil (CVV: 188).
- Aviso legal claro no registo e no rodapé da landing page: "A NutriPhase dá informação geral de bem-estar e não substitui aconselhamento médico." Não repetir em todos os ecrãs.
- Nunca recomendar medicação, doses de suplementos ou THS. Pode explicar o que existe e sugerir falar com o médico.
- **RGPD (dados de saúde = categoria especial):**
  - Consentimento explícito, separado e registado (com data e versão do texto) para dados de saúde, outro para marketing e outro para analítica.
  - Política de privacidade e termos em pt-PT e pt-BR (com referência também à LGPD para o Brasil).
  - Dados alojados na UE (região da UE no Supabase).
  - Exportar os meus dados (JSON + PDF) e apagar a conta e todos os dados, num clique e com confirmação.
  - Fotografias das refeições: apagar do armazenamento depois da análise, a não ser que ela escolha guardar.
  - Nunca enviar dados identificáveis para a analítica; usar IDs anónimos.

---

### 12. Modelo de dados (Supabase)

Tabelas mínimas (todas com RLS: cada utilizadora só vê os seus dados):

- `profiles` (id, nome, data_nascimento, país, idioma, fase, ths, objetivo, altura_cm, limitações[], restrições[], alimentos_evitar[], tempo_cozinha, nível_atividade, nível_força, criado_em)
- `consents` (user_id, tipo, versão, aceite, data)
- `daily_targets` (user_id, data_inicio, kcal, proteína_g, hidratos_g, gordura_g, fibra_g, água_ml, passos)
- `weight_logs` (user_id, data, peso_kg, cintura_cm)
- `checkins` (user_id, data, sono, energia, humor, sintomas jsonb, afrontamentos_n, menstruação, ths_tomada, álcool, cafeína, nota)
- `recipes`, `recipe_ingredients`, `workouts`, `exercises`, `workout_exercises`
- `meal_plans` (user_id, semana, dia, tipo_refeição, recipe_id, feito)
- `workout_plans` (user_id, semana, dia, workout_id, feito, duração_real)
- `meal_logs` (user_id, data, origem: plano|foto|manual, alimentos jsonb, kcal, macros, confirmado)
- `insights` (user_id, semana, tipo, texto, dados jsonb)
- `achievements`, `user_achievements`
- `subscriptions` (user_id, stripe_customer_id, estado, plano, fim_período, em_trial)
- `quiz_sessions` (id anónimo, respostas jsonb, email, convertido, utm_source, utm_campaign, criado_em)
- `referrals`

Seeds com receitas e treinos de exemplo, **marcados como exemplo** e nunca mostrados como dados da utilizadora. **Nada de "modo demonstração" com dados falsos numa conta real.**

---

### 13. Analítica (eventos PostHog)

`landing_view`, `quiz_start`, `quiz_step_{n}`, `quiz_complete`, `email_captured`, `result_view`, `paywall_view`, `checkout_start`, `trial_start`, `subscription_start`, `subscription_cancel`, `app_install`, `onboarding_complete`, `checkin_done`, `meal_marked`, `meal_photo`, `workout_done`, `weekly_report_open`, `referral_sent`.
Guardar sempre `utm_source`, `utm_medium` e `utm_campaign` desde a primeira visita até ao pagamento.

Painel interno (`/admin`, só para a conta de administrador): funil do quiz ao pagamento, conversão trial → pago, retenção por semana, sintomas mais escolhidos e respostas mais comuns no quiz.

---

### 14. Notificações (no máximo 2 por dia, todas desligáveis)

- Manhã (hora escolhida): "Bom dia, Ana. Como dormiste?"
- Antes do jantar (opcional): "O teu jantar de hoje: [receita]. Leve, para dormires melhor."
- Dias sem treino de força há 4 dias: "10 minutos de força hoje? Os teus ossos agradecem."
- Domingo à noite: relatório semanal.
- 2 dias antes do fim do período grátis: email transparente.
- Nunca usar culpa ("Estás a falhar a tua sequência!").

---

### 15. Estados vazios, erros e consistência

- Todo o ecrã sem dados tem um estado vazio útil, com ilustração, frase calorosa e **uma** ação ("Ainda não há registos. Faz o teu primeiro check-in. Leva 30 segundos.").
- Sem ligação à internet: o plano do dia e a lista de compras funcionam offline; os check-ins ficam em fila e sincronizam depois.
- Datas, números e unidades no formato local (1.750 kcal, 25/02/2027, kg, cm).
- Qualquer número que apareça em dois ecrãs tem de ser igual (teste automático para isto).

---

### 16. Fases de construção

Constrói **uma fase de cada vez**. No fim de cada fase, corre os testes, mostra o que foi feito e espera pela minha confirmação.

1. **Fundação:** projeto Next.js, Tailwind, tema visual, i18n pt-PT e pt-BR, Supabase (esquema + RLS + seeds), autenticação, PWA instalável.
2. **Funil web:** landing page, quiz completo, ecrã de resultado, paywall, Stripe (checkout, webhooks, portal), emails transacionais e de recuperação, eventos de analítica.
3. **Núcleo da app:** onboarding guiado, separador Hoje, check-in e separador Sentir (calendário e gráficos), perfil.
4. **Planos:** `calculateTargets`, motor de planos, separador Comer (com lista de compras), separador Mexer (com vídeos e temporizador).
5. **Inteligência:** fotografia de refeições com IA, ligações descobertas, relatório semanal, exportação em PDF para o médico.
6. **Retenção e crescimento:** notificações, conquistas, convidar amiga, conteúdos Aprender, painel `/admin`.
7. **Polimento:** acessibilidade (auditoria Lighthouse ≥ 90 em acessibilidade e desempenho), testes Playwright dos fluxos críticos, revisão de textos e conformidade RGPD.

---

### 17. Critérios de aceitação

- [ ] Nenhuma palavra em inglês visível na interface em pt-PT ou em pt-BR.
- [ ] A meta de calorias e de proteína é igual em todos os ecrãs, por vir da mesma fonte.
- [ ] O plano do separador Hoje é exatamente o mesmo do separador Comer.
- [ ] A saudação usa o nome da utilizadora.
- [ ] Nenhuma conta real mostra dados simulados.
- [ ] Menores de 18 anos não conseguem concluir o quiz nem criar conta.
- [ ] O objetivo "perder peso" está bloqueado com IMC < 20, e nunca há metas abaixo de 1.300 kcal.
- [ ] Do primeiro ecrã do quiz ao pagamento demora menos de 4 minutos em telemóvel.
- [ ] A primeira entrada na app leva ao check-in guiado, não a um painel vazio.
- [ ] O check-in diário faz-se em menos de 30 segundos.
- [ ] Todos os treinos e receitas têm imagem própria.
- [ ] Texto ≥ 17px, alvos de toque ≥ 48px, contraste AA.
- [ ] Consentimentos RGPD separados e registados; exportar e apagar dados funciona.
- [ ] Webhooks do Stripe atualizam o estado da subscrição e bloqueiam as funcionalidades pagas quando expira.
- [ ] Os eventos de analítica do funil disparam todos, com UTM preservados.
- [ ] Os textos de saúde passam pela lista de palavras proibidas da secção 3.

---

### 18. Fora de âmbito nesta versão

App nativa nas lojas, integração com Apple Health/Google Fit, comunidade/fórum dentro da app, consultas em vídeo, planos para homens ou para menores, marketplace de suplementos.

## FIM DO PROMPT

---

### Notas para ti (não enviar à IA)

- **Valida os números nutricionais com uma nutricionista** antes de lançar: a proteína, o mínimo de calorias e as etiquetas de benefício das receitas. Isto dá-te segurança legal e é também um argumento de venda.
- As receitas e os treinos (secção 10) são o trabalho mais demorado e o que mais valor tem. A IA pode ajudar a rascunhar, mas cada receita deve ser revista por uma pessoa.
- Antes da fase 4, fala com pelo menos 10 mulheres do nicho e ajusta o quiz às palavras que elas usam.
