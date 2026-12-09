# NutriPhase

Alimentação, treino e sono para mulheres na perimenopausa, menopausa e pós-menopausa.
PWA em Next.js (App Router) + TypeScript + Tailwind CSS + Supabase.

## Estado

**Fase 1 — Fundação** (concluída): tema visual, pt-PT/pt-BR, esquema Supabase com RLS, autenticação, PWA instalável.
As fases seguintes estão descritas na especificação do produto (secção 16).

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
3. Em *Authentication → URL Configuration*: `Site URL` = `NEXT_PUBLIC_SITE_URL` e adicionar
   `<site>/auth/callback` às *Redirect URLs*.
4. Ativar os fornecedores Google e Apple em *Authentication → Providers*.
5. Conta de administração: definir `app_metadata.role = "admin"` nessa utilizadora (só pelo servidor/painel).

## Comandos

| Comando | O que faz |
|---|---|
| `npm run dev` | servidor de desenvolvimento |
| `npm run build` / `npm start` | build e servidor de produção |
| `npm test` | testes (Vitest), incluindo migrações + RLS num Postgres em memória (PGlite) |
| `npm run typecheck` / `npm run lint` | TypeScript e ESLint |
| `npm run icons` | gera os ícones PNG a partir de `scripts/icon.svg` |

## Organização

```
messages/                 textos da interface (pt-PT.json, pt-BR.json) — nenhum texto nos componentes
src/app/[locale]/         páginas (pt-PT sem prefixo: /entrar; pt-BR com prefixo: /pt-BR/entrar)
  (public)/               início, instalar, termos, privacidade
  (auth)/                 entrar, registar, recuperar, nova-palavra-passe, menor + ações do servidor
  (app)/                  área com sessão (exige nome e data de nascimento ≥ 18 anos)
src/app/auth/callback     regresso dos emails e do login social
src/proxy.ts              idioma + renovação da sessão + proteção das rotas
src/lib/                  utilitários (idade, paleta/contraste, regras de linguagem, Supabase)
supabase/migrations/      esquema, RLS e armazenamento
supabase/seed.sql         conquistas + conteúdos de EXEMPLO (não publicados)
public/sw.js              service worker (offline: páginas visitadas + ecrã sem ligação)
tests/unit/               testes
```

## Regras que os testes garantem

- Todas as tabelas do esquema `public` têm RLS; cada utilizadora só vê os seus dados.
- Menores de 18 anos não criam conta (validação no formulário **e** na base de dados).
- Nenhuma meta diária abaixo de 1.300 kcal (restrição na base de dados).
- Receitas e treinos só podem ser publicados com imagem própria e revisão.
- pt-PT e pt-BR com as mesmas chaves; sem palavras em inglês nem expressões proibidas (secção 3).
- Contraste WCAG AA de todas as combinações de cores da paleta, em modo claro e escuro.
