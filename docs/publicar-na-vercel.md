# Publicar a NutriPhase na Vercel: passo a passo

Este guia leva a app do repositório até um endereço público a funcionar, com contas, pagamentos, emails e notificações.
Faz os passos pela ordem: alguns precisam de valores criados nos anteriores.

Tempo estimado: uma tarde, sem contar com a verificação do domínio de email (pode demorar umas horas).

---

## 0. Antes de começar

Vais precisar de contas nestes serviços:

| Serviço | Para quê | Obrigatório? |
|---|---|---|
| Vercel | Alojar a app | Sim |
| Supabase | Base de dados, contas e fotografias | Sim |
| Stripe | Pagamentos e subscrições | Sim |
| Resend | Enviar emails | Sim (sem ele, os emails não saem) |
| Anthropic (console.anthropic.com) | Assistente, fotografias e relatório semanal | Não: sem chave, a app usa as alternativas sem IA |
| PostHog (região UE) | Estatísticas, só com consentimento | Não |
| Um domínio (ex.: nutriphase.pt) | Endereço próprio e emails | Muito recomendado |

**Plano da Vercel.** A app tem 5 tarefas agendadas: emails e planos de hora a hora, lembretes de 15 em 15 minutos e limpeza diária.
Tanto quanto sei, o plano gratuito (Hobby) só corre tarefas agendadas uma vez por dia e não é para uso comercial.
Por isso conta com o plano **Pro**. Confirma o preço e os limites atuais em vercel.com/pricing antes de decidir.

**Precisas também, no teu computador:** Node.js 20 ou mais recente e o repositório clonado
(`git clone` e depois `npm install`).

---

## 1. Juntar o código no ramo principal

Todo o trabalho está no ramo `claude/nutriphase-app-wflsba`. A Vercel publica em produção a partir do ramo principal (`main`).

1. No GitHub, abre um *pull request* de `claude/nutriphase-app-wflsba` para `main` e faz *merge*.
2. Em alternativa, mais tarde, na Vercel: *Settings → Git → Production Branch* e escolhe `claude/nutriphase-app-wflsba`.

A primeira opção é a mais limpa.

---

## 2. Gerar os segredos

Corre isto no terminal, na pasta do projeto, e guarda os resultados num sítio seguro (por exemplo num gestor de palavras-passe):

```bash
openssl rand -hex 32            # → APP_TOKEN_SECRET
openssl rand -hex 32            # → CRON_SECRET (outro valor, diferente do primeiro)
npx web-push generate-vapid-keys
# → "Public Key"  = NEXT_PUBLIC_VAPID_PUBLIC_KEY
# → "Private Key" = VAPID_PRIVATE_KEY
```

Nunca partilhes estes valores nem os ponhas no código.

---

## 3. Supabase (base de dados)

1. Em supabase.com, cria um projeto **na região de Frankfurt (eu-central-1)**. Guarda a palavra-passe da base de dados.
2. Em *Project Settings → API* copia:
   - *Project URL* → `NEXT_PUBLIC_SUPABASE_URL`
   - chave *anon* ou *publishable* → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - chave *service_role* ou *secret* → `SUPABASE_SERVICE_ROLE_KEY` (**só no servidor, nunca no browser**)
3. Aplica as migrações (todas as tabelas e a RLS) a partir do teu computador:
   ```bash
   npx supabase login
   npx supabase link --project-ref <ref-do-projeto>
   npx supabase db push
   ```
   O `<ref-do-projeto>` é o código que aparece no endereço do projeto (`https://<ref>.supabase.co`).
4. Dados iniciais (catálogo de conquistas): abre o *SQL Editor*, cola o conteúdo de `supabase/seed.sql` e corre.
   As receitas e treinos de exemplo desse ficheiro ficam como rascunho e nunca aparecem às utilizadoras.
5. *Authentication → Sign In / Providers*:
   - Email: ligado.
   - Google e Apple: liga-os se quiseres os botões «Entrar com Google/Apple». Cada um precisa das credenciais
     do respetivo fornecedor (o próprio Supabase explica os passos). Se não os ligares, esses botões dão erro.
6. *Authentication → Emails → SMTP Settings*: liga o SMTP próprio com as credenciais do Resend (passo 5).
   O envio de emails incluído no Supabase tem um limite muito baixo e não serve para produção.
7. *Authentication → URL Configuration* fica para o passo 8, quando souberes o endereço final.

---

## 4. Stripe (pagamentos)

Começa em **modo de teste** (botão *Test mode*). Só passas para o modo real no passo 11.

1. *Product catalog → Add product* «NutriPhase» com dois preços recorrentes em euros:
   - anual: 39,99 € por ano → ID `price_…` em `STRIPE_PRICE_ANNUAL`
   - mensal: 9,99 € por mês → ID `price_…` em `STRIPE_PRICE_MONTHLY`

   Se mudares os valores, muda também `PRICE_ANNUAL_CENTS` e `PRICE_MONTHLY_CENTS`, que têm de ser iguais aos do Stripe.
2. Opcional, para o Brasil: os mesmos dois preços em reais → `STRIPE_PRICE_ANNUAL_BRL`, `STRIPE_PRICE_MONTHLY_BRL`
   e os valores em `PRICE_ANNUAL_BRL_CENTS`, `PRICE_MONTHLY_BRL_CENTS`.
3. *Settings → Billing → Customer portal*: ativa cancelar, mudar de plano e ver faturas.
4. *Developers → API keys*: a *Secret key* vai para `STRIPE_SECRET_KEY`.
5. O webhook fica para o passo 9 (precisa do endereço da app).

---

## 5. Resend (emails)

1. Em resend.com, *Domains → Add domain* com o teu domínio e cria os registos DNS que ele indicar
   (no sítio onde compraste o domínio). Espera até aparecer «Verified».
2. *API Keys → Create* → `RESEND_API_KEY`.
3. `EMAIL_FROM`, por exemplo: `NutriPhase <ola@nutriphase.pt>` (tem de usar o domínio verificado).
4. Usa as mesmas credenciais no SMTP do Supabase (passo 3.6): servidor `smtp.resend.com`, porta 465,
   utilizador `resend`, palavra-passe = a chave da API.

---

## 6. Anthropic e PostHog (opcionais)

- **Anthropic:** em console.anthropic.com cria uma chave → `ANTHROPIC_API_KEY`. Define também lá um limite de gasto mensal.
  A app tem o seu próprio limite (`AI_MONTHLY_BUDGET_USD`, por omissão 300) e avisa `ADMIN_EMAIL` aos 80 % e aos 100 %.
- **PostHog:** cria um projeto na **região UE** e copia a *Project API key* → `NEXT_PUBLIC_POSTHOG_KEY`.

---

## 7. Vercel (alojamento)

1. Em vercel.com: *Add New → Project → Import* o repositório `Meu-projeto` do GitHub.
2. A Vercel reconhece o Next.js sozinha: não mudes os comandos de build.
3. Antes de carregar em *Deploy*, abre *Environment Variables* e cria as da tabela abaixo, para *Production*
   (e para *Preview*, se quiseres testar ramos). Por agora, `NEXT_PUBLIC_SITE_URL` fica com o endereço
   que a Vercel te der (ex.: `https://meu-projeto.vercel.app`).
4. *Deploy*. A região já está definida no `vercel.json` (Frankfurt, `fra1`).

### Variáveis de ambiente

| Variável | Onde a obténs |
|---|---|
| `NEXT_PUBLIC_SITE_URL` | O endereço da app, sem barra no fim |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` | Passo 3 |
| `STRIPE_SECRET_KEY`, `STRIPE_PRICE_ANNUAL`, `STRIPE_PRICE_MONTHLY`, `PRICE_ANNUAL_CENTS`, `PRICE_MONTHLY_CENTS` | Passo 4 |
| `STRIPE_WEBHOOK_SECRET` | Passo 9 |
| `TRIAL_MODE` | `free_7_days` (7 dias grátis) ou `first_week_1eur` (+ `STRIPE_PRICE_FIRST_WEEK`) |
| `APP_TOKEN_SECRET`, `CRON_SECRET` | Passo 2 |
| `RESEND_API_KEY`, `EMAIL_FROM` | Passo 5 |
| `ANTHROPIC_API_KEY`, `AI_MONTHLY_BUDGET_USD`, `ADMIN_EMAIL` | Passo 6 |
| `NEXT_PUBLIC_POSTHOG_KEY`, `NEXT_PUBLIC_POSTHOG_HOST` (`https://eu.i.posthog.com`) | Passo 6 |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` | Passo 2 |
| `VAPID_SUBJECT` | `mailto:` + o teu email de contacto |
| `PRIVACY_EMAIL` | Email para questões de privacidade (aparece na política) |
| `NUTRITIONIST_*` | Só com dados reais e autorizados da nutricionista; vazio esconde a secção |

A lista completa, com comentários, está em `.env.example`.

**Importante:** as variáveis que começam por `NEXT_PUBLIC_` ficam gravadas no momento do build.
Se mudares alguma, faz *Redeploy*.

**Segurança:** só as variáveis com `NEXT_PUBLIC_` chegam ao browser. A `ANTHROPIC_API_KEY`, a `SUPABASE_SERVICE_ROLE_KEY`
e as chaves do Stripe nunca podem ter esse prefixo.

---

## 8. Domínio e endereços de regresso

1. Vercel → *Settings → Domains*: adiciona o domínio e cria os registos DNS indicados.
2. Muda `NEXT_PUBLIC_SITE_URL` para `https://<o-teu-domínio>` e faz *Redeploy*.
3. Supabase → *Authentication → URL Configuration*:
   - *Site URL* = `https://<o-teu-domínio>`
   - *Redirect URLs*: acrescenta `https://<o-teu-domínio>/auth/callback`

---

## 9. Webhook do Stripe

1. Stripe → *Developers → Webhooks → Add endpoint*
   - URL: `https://<o-teu-domínio>/api/stripe/webhook`
   - Eventos:
     - `checkout.session.completed`
     - `customer.subscription.created`
     - `customer.subscription.updated`
     - `customer.subscription.deleted`
     - `invoice.paid` (é o que dá o mês grátis a quem convida uma amiga)
2. Copia o *Signing secret* (`whsec_…`) → `STRIPE_WEBHOOK_SECRET` na Vercel → *Redeploy*.

---

## 10. Primeira conta de administração

1. Cria a tua conta na app (ou passa pelo quiz e pelo pagamento de teste).
2. No *SQL Editor* do Supabase:
   ```sql
   update auth.users
   set raw_app_meta_data = raw_app_meta_data || '{"role": "admin"}'
   where email = 'o-teu-email@exemplo.pt';
   ```
3. Sai e volta a entrar. Em «Eu» aparece a ligação para o painel interno (`/admin`).

---

## 11. Verificar antes de abrir ao público

Em modo de teste do Stripe, percorre tudo no telemóvel:

- [ ] Quiz completo → resultado → planos → pagamento com o cartão de teste `4242 4242 4242 4242` (qualquer data futura e qualquer código)
- [ ] Chega o email de boas-vindas e consegues entrar
- [ ] Onboarding, check-in do dia e separador Hoje
- [ ] Em «Eu»: ativar notificações e receber uma (no iPhone, só depois de instalar a app no ecrã inicial)
- [ ] «Pergunta à NutriPhase» responde (ou mostra a alternativa, se não puseste a chave da Anthropic)
- [ ] Descarregar os meus dados (JSON e PDF)
- [ ] Vercel → *Settings → Cron Jobs*: as 5 tarefas aparecem e correm sem erros (*Logs*)
- [ ] Cancelar a subscrição no portal do Stripe e confirmar que a app reflete isso
- [ ] Apagar uma conta de teste e confirmar que os dados desaparecem

Quando estiver tudo bem:

1. No Stripe, sai do modo de teste, recria os preços e o webhook em modo real e troca `STRIPE_SECRET_KEY`,
   `STRIPE_PRICE_*` e `STRIPE_WEBHOOK_SECRET` pelos valores reais.
2. *Redeploy*.

---

## 12. O que falta para além da parte técnica

- **Receitas e treinos:** sem conteúdo publicado, Comer e Mexer mostram um estado vazio. Importa-os com
  `npm run content:import -- conteudo.json --publish` (ver `scripts/content/README.md`).
- **Nutricionista:** tem de rever os 6 artigos de «Aprender» antes de ficarem visíveis, e dar os dados para `NUTRITIONIST_*`.
- **Jurista:** tem de rever a política de privacidade e os termos, que estão marcados como versão provisória.
  Inclui confirmar se o cookie `np_utm` precisa de consentimento.
- **Testemunhos:** só reais e com autorização escrita (`src/config/site.ts`). Enquanto não houver, a secção fica escondida.

---

## Se algo correr mal

| Sintoma | Causa provável |
|---|---|
| «O serviço de contas ainda não está ligado» | Faltam as variáveis do Supabase, ou não fizeste *Redeploy* depois de as pôr |
| O login por email não chega | SMTP do Supabase por configurar (passo 3.6) ou domínio do Resend não verificado |
| Depois de pagar, a conta não fica ativa | Webhook do Stripe sem os eventos certos ou com o segredo errado (passo 9); vê *Developers → Webhooks → tentativas* |
| Os links dos emails abrem `localhost` | `NEXT_PUBLIC_SITE_URL` errado; corrige e faz *Redeploy* |
| As tarefas agendadas dão 401 | `CRON_SECRET` em falta na Vercel |
| Não chegam notificações | Chaves VAPID em falta, ou no iPhone a app não está instalada no ecrã inicial |
