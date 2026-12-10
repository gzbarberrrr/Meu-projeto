# NutriPhase

Alimentação, treino e sono para mulheres na perimenopausa, menopausa e pós-menopausa.
PWA em Next.js (App Router) + TypeScript + Tailwind CSS + Supabase.

## Estado

**Fase 1 — Fundação** (concluída): tema visual, pt-PT/pt-BR, esquema Supabase com RLS, autenticação, PWA instalável.
**Fase 2 — Funil e pagamentos** (concluída): landing page, questionário de 16 passos, resultado com o plano,
página de planos, Stripe (checkout, webhooks, portal), emails transacionais e de recuperação, analítica com consentimento.
**Fase 3 — Núcleo da app** (concluída): navegação com 5 separadores, onboarding guiado, Hoje, registo diário
(com fila offline e bandeiras vermelhas), Sentir (calendário e tendências de 7/30/90 dias), Eu (perfil, metas
explicadas, peso, lembretes, subscrição, consentimentos, exportar e apagar a conta).
**Fase 4 — Planos** (concluída): `calculateTargets`, motor de planos determinístico, Comer (plano por dia, receitas
por região, "Trocar" com alternativas equivalentes, lista de compras offline com partilha por WhatsApp), Mexer
(treinos da semana, "Dia sem energia", exercícios com vídeo ou imagem, leitor com temporizador e ecrã ligado) e
importação de conteúdos validada. Sem receitas e treinos publicados, Comer e Mexer mostram um estado vazio honesto.
As fases seguintes estão descritas na especificação do produto (secção 16).

## Publicar

Passo a passo para pôr a app no ar na Vercel: [`docs/publicar-na-vercel.md`](docs/publicar-na-vercel.md).

## Arrancar

```bash
npm install
cp .env.example .env.local   # preencher as chaves do Supabase
npm run dev
```

Sem as variáveis do Supabase a app arranca na mesma; os formulários de conta mostram
"O serviço de contas ainda não está ligado".

### Supabase

1. Criar o projeto numa **região da UE** (ex.: Frankfurt).
2. Aplicar as migrações e os dados iniciais:
   ```bash
   npx supabase link --project-ref <ref>
   npx supabase db push
   psql "$DATABASE_URL" -f supabase/seed.sql
   ```
   Em local: `npx supabase start` (usa `supabase/config.jsonc`, com Docker).
3. Em *Authentication → URL Configuration*: `Site URL` = `NEXT_PUBLIC_SITE_URL` e adicionar
   `<site>/auth/callback` às *Redirect URLs*.
4. Ativar os fornecedores Google e Apple em *Authentication → Providers*.
5. Conta de administração: definir `app_metadata.role = "admin"` nessa utilizadora (só pelo servidor/painel).

### Stripe

1. Criar dois preços recorrentes (anual e mensal) e pôr os IDs em `STRIPE_PRICE_ANNUAL` / `STRIPE_PRICE_MONTHLY`.
   Os valores mostrados vêm de `PRICE_*_CENTS`: têm de coincidir com os do Stripe.
2. Webhook para `<site>/api/stripe/webhook` com os eventos `checkout.session.completed` e
   `customer.subscription.created|updated|deleted` e `invoice.paid`; o segredo vai para `STRIPE_WEBHOOK_SECRET`.
3. Ativar o *Customer Portal* (cancelar, mudar de plano, faturas).
4. Testar em local: `stripe listen --forward-to localhost:3000/api/stripe/webhook`.

Fluxo: questionário → `/resultado` → `/planos` → Stripe Checkout → `/api/checkout/concluido`.
A conta é criada depois do pagamento com o email do questionário. Se a conta foi criada por este
pagamento, a pessoa entra logo (uma única vez, até 1 hora depois); se já existia, recebe o pedido para entrar.

### Emails e tarefas agendadas

- Resend (`RESEND_API_KEY`, `EMAIL_FROM` num domínio verificado). Sem chave, os emails vão para o registo do servidor.
- `vercel.json` chama `/api/cron/emails` de hora a hora (com `CRON_SECRET`): sequência de recuperação
  (dias 1, 3, 5, 7 e 9, só com consentimento de marketing) e aviso ~2 dias antes do fim do período grátis.
- Um email cujo conteúdo real ainda não existe (sem receita publicada, sem nutricionista, sem testemunho,
  sem cupão) **não é enviado**: nada é inventado.

### Conteúdos (receitas e treinos)

O motor de planos só usa conteúdo **publicado** (com imagem própria e revisão); os exemplos de `seed.sql` nunca
aparecem. A equipa importa o conteúdo com `npm run content:import -- ficheiro.json [--check | --publish]`, que valida
as duas línguas, as palavras proibidas, os macros e as imagens: ver [`scripts/content/README.md`](scripts/content/README.md).

`/api/cron/planos` corre de hora a hora e gera o plano da semana de quem está na segunda-feira às 00:00 no seu fuso
(com subscrição ativa). O plano também é gerado na primeira visita da semana e refeito quando ela muda o perfil.

### Analítica

PostHog na região UE, só depois de "Aceitar" no aviso de consentimento. Sem captura automática, sem IP,
sem nome nem email: o identificador é o da sessão anónima do questionário. As UTM da primeira visita
ficam no cookie `np_utm` (90 dias) e acompanham os eventos até ao pagamento.

## Comandos

| Comando | O que faz |
|---|---|
| `npm run dev` | servidor de desenvolvimento |
| `npm run build` / `npm start` | build e servidor de produção |
| `npm test` | testes (Vitest), incluindo migrações + RLS num Postgres em memória (PGlite) |
| `npm run typecheck` / `npm run lint` | TypeScript e ESLint |
| `npm run content:import -- f.json` | valida e importa receitas, exercícios e treinos (`--check`, `--publish`) |
| `npm run icons` | gera os ícones PNG a partir de `scripts/icon.svg` |

## Organização

```
messages/                 textos da interface (pt-PT.json, pt-BR.json) — nenhum texto nos componentes
src/app/[locale]/         páginas (pt-PT sem prefixo: /entrar; pt-BR com prefixo: /pt-BR/entrar)
  (public)/               landing page, instalar, termos, privacidade, emails-cancelados
  (funil)/                quiz, resultado, planos, bem-vinda
  (auth)/                 entrar, registar, recuperar, nova-palavra-passe, menor + ações do servidor
  (app)/                  área com sessão (exige nome e data de nascimento ≥ 18 anos)
src/app/auth/callback     regresso dos emails e do login social
src/app/api/              checkout/concluido, stripe/webhook, stripe/portal, email/cancelar, cron/emails, cron/planos
src/config/               preços, regras de nutrição (calculateTargets), regras dos planos, consentimentos, nutricionista/testemunhos
src/lib/plans/            motor de planos, lista de compras e passos do leitor de treino (lógica pura, testada)
src/server/               código só do servidor: faturação, emails, quiz, app, planos, ligações assinadas
src/proxy.ts              idioma + renovação da sessão + proteção das rotas
src/lib/                  utilitários (idade, paleta/contraste, regras de linguagem, Supabase)
supabase/migrations/      esquema, RLS e armazenamento
supabase/seed.sql         conquistas + conteúdos de EXEMPLO (não publicados)
public/sw.js              service worker (offline: plano do dia, lista de compras, páginas visitadas)
scripts/content/          importação validada de conteúdos
tests/unit/               testes
```

## Regras que os testes garantem

- Todas as tabelas do esquema `public` têm RLS; cada utilizadora só vê os seus dados.
- Menores de 18 anos não criam conta (validação no formulário **e** na base de dados).
- Nenhuma meta diária abaixo de 1.300 kcal (restrição na base de dados).
- Receitas e treinos só podem ser publicados com imagem própria e revisão.
- pt-PT e pt-BR com as mesmas chaves; sem palavras em inglês nem expressões proibidas (secção 3).
- `calculateTargets`: nunca abaixo de 1.300 kcal, proteína entre 1,2 e 1,6 g/kg, "perder peso" bloqueado com IMC < 20.
- Questionário: passos condicionais, menores de 18 param, pré-visualização só com conteúdo publicado.
- Emails: todos os modelos completos nas duas línguas, com o nome escapado; ligações assinadas que expiram.
- Analítica: nunca envia email, nome ou peso.
- Só `server/app/targets.ts` escreve metas e só `server/app/profile.ts` as lê para os ecrãs (números iguais em todo o lado).
- Registo diário: escalas validadas, bandeiras vermelhas (sangramento pós-menopausa, dor no peito, autoagressão,
  tristeza persistente, perda de peso não procurada), datas no fuso da utilizadora.
- Planos: meta ±5% e proteína atingida, a mesma receita no máximo 2 vezes por semana, restrições e alimentos
  evitados respeitados, treinos adaptados às limitações; Hoje, Comer e Mexer leem o plano pela mesma função.
- Um treino só é publicado com exercícios e com vídeo ou imagem em todos eles (restrição na base de dados).
- Importação de conteúdos: duas línguas, sem palavras proibidas nem em inglês, kcal coerentes com os macros.
- Contraste WCAG AA de todas as combinações de cores da paleta, em modo claro e escuro.
