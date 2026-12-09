# Como rodar

Como instalar, configurar e executar o SpendSmart na sua máquina, e como rodar cada suíte de testes.
Siga as seções em ordem na primeira vez.

## 1. Pré-requisitos

| Ferramenta                                                                             | Para que serve                        |
| :------------------------------------------------------------------------------------- | :------------------------------------ |
| [Node.js](https://nodejs.org/) (versão em `engines` no `package.json`)                 | Next.js, Jest, Playwright, Stryker    |
| [Docker](https://docs.docker.com/get-started/get-docker/)                              | Containers do Supabase local          |
| [Supabase CLI](https://supabase.com/docs/guides/local-development/cli/getting-started) | Postgres + Auth + RLS + Studio locais |

Docker e Supabase CLI só são necessários para **abrir a aplicação** e para os testes que falam com o
Supabase (RLS e E2E). Unidade, integração com pg-mem, regressão e mutação rodam só com Node.js.

No Linux, o usuário precisa estar no grupo `docker` para rodar sem `sudo`
(`sudo usermod -aG docker $USER` e reiniciar a sessão).

## 2. Instalação e configuração

```bash
git clone https://github.com/MViniciusCoffe/SpendSmart.git
cd SpendSmart
npm install                       # também ativa os hooks do Husky (pre-commit e commit-msg)
supabase start                    # sobe Postgres, Auth, Kong e Studio e aplica as migrations
cp .env.local.example .env.local  # preencha com a saída de `npm run infra:status`
```

O que vai em cada variável do `.env.local` está em [ambientes.md](ambientes.md#2-variáveis).

> **Só o `.env.local`.** Não crie `.env.development` (o Next.js o carregaria como fallback) e não
> defina `TEST_DATABASE_URL` no `.env.local` (§4). Arquivos `.env*` reais nunca são commitados.

## 3. Executar a aplicação

```bash
npm run dev
```

O `npm run dev` (`scripts/dev.js`) recusa iniciar se o `.env.local` faltar, se a URL dele não for
local ou se existir um `.env.development`; sobe o Supabase se ele estiver parado; espera os containers
ficarem saudáveis; só então inicia o Next.js. `Ctrl+C` encerra os dois.

| Endereço                       | O que é                                  |
| :----------------------------- | :--------------------------------------- |
| <http://localhost:3000>        | Aplicação                                |
| <http://localhost:3000/health> | Prontidão: banco e Auth (200 ou 503)     |
| <http://localhost:54323>       | Supabase Studio (tabelas, usuários, SQL) |

O banco local começa vazio. Crie uma conta em `/register`: ela já vem com as categorias padrão.

### Comandos do Supabase local

| Comando                 | Efeito                                                           |
| :---------------------- | :--------------------------------------------------------------- |
| `npm run infra:up`      | `supabase start`: sobe a stack e aplica as migrations na criação |
| `npm run infra:status`  | URLs, chaves e estado dos containers                             |
| `npm run migrations:up` | Aplica só as migrations pendentes, preservando os dados          |
| `npm run infra:reset`   | **Apaga os dados**, recria o banco e aplica todas as migrations  |
| `npm run infra:studio`  | Abre o Studio                                                    |
| `npm run infra:down`    | Para os containers, preservando os volumes                       |

Criar e aplicar migrations nos bancos remotos: [migrations.md](migrations.md).

### Postgres puro (opcional, sem Auth e sem RLS)

O `infra/compose.yaml` sobe só um Postgres. Não dá para abrir a aplicação contra ele (falta o Auth);
serve para conferir que as migrations rodam num banco sem `auth.users`.

```bash
npm run services:up                                  # sobe e espera o healthcheck
npm run migrations:push -- --target docker --apply   # aplica supabase/migrations/*.sql
npm run services:down
```

Ele valida tabelas, constraints, FKs entre as tabelas públicas, índices e o trigger de `updated_at`.
**Não** valida RLS, políticas, `GRANT`s nem as FKs para `auth.users`: o guard
`IF to_regclass('auth.users') IS NOT NULL` das migrations pula essa parte. Um banco sem `auth.users`
passa sem nenhuma barreira de isolamento, então segurança só se testa com o Supabase CLI.

## 4. Executar os testes

| Suíte                 | Comando                             | Precisa do Supabase local | O que verifica                                         |
| :-------------------- | :---------------------------------- | :------------------------ | :----------------------------------------------------- |
| Unidade               | `npm test`                          | não                       | `src/services/` e `src/lib/` com o Supabase mockado    |
| Cobertura             | `npm run test:coverage`             | não                       | Unidade + relatório em `coverage/`                     |
| Integração (pg-mem)   | `npm run test:integration`          | não                       | Constraints, FKs e unicidade, com o schema dos `.sql`  |
| Regressão             | `npm run test:regression`           | não                       | Defeitos já corrigidos                                 |
| Integração Supabase   | `npm run test:integration:supabase` | sim                       | RLS real, triggers, RPCs e privilégios                 |
| Sistema (E2E)         | `npm run test:e2e`                  | sim                       | Fluxos no navegador e acessibilidade WCAG A/AA         |
| Aceitação (use cases) | `npm run demo`                      | sim, ou `--alvo producao` | Cada user story na tela; `npm run demo -- --lista`     |
| Mutação               | `npm run test:mutation`             | não                       | Eficácia da suíte de unidade (Stryker)                 |
| Carga                 | `npm run test:load`                 | sim                       | k6 contra o build local; `npm run test:load -- --help` |
| Todas as suítes Jest  | `npm run test:all`                  | sim                       | Unidade, pg-mem, regressão e Supabase                  |

O que cada nível cobre e por quê: [plano de testes](../testes/plano-de-testes.md).

- **E2E:** na primeira vez, `npx playwright install --with-deps chromium`. O comando faz `next build`,
  sobe `next start` na porta 3100 (não colide com o `npm run dev`), roda e derruba o servidor. Os
  testes criam e apagam os próprios usuários e recusam rodar se o `.env.local` não for local.
  Relatório: `npm run test:e2e:report`; navegador visível: `npm run test:e2e:headed`; passo a passo:
  `npm run test:e2e:ui`.
- **Cobertura:** `coverage/lcov-report/index.html`. **Mutação:** `reports/mutation/mutation.html`.
- **`TEST_DATABASE_URL` apaga dados.** Ela troca o pg-mem por um Postgres real, e os testes de
  integração apagam `auth.users`, `categories` e `transactions` antes de cada caso. Como o
  `tests/setup.js` carrega o `.env.local`, defini-la lá apaga o Supabase local a cada execução. Passe
  só na linha de comando, apontando para um banco descartável.
- **Isolamento entre usuários só se testa no Supabase.** Contra Postgres puro ou pg-mem, o teste
  passa sem RLS nenhum: falso positivo.

## 5. Qualidade de código

| Verificação       | Comando                                                         |
| :---------------- | :-------------------------------------------------------------- |
| ESLint            | `npm run lint:eslint:check` (corrigir: `lint:eslint:fix`)       |
| Prettier          | `npm run lint:prettier:check` (formatar: `lint:prettier:write`) |
| Regras do projeto | `npm run check:agents`                                          |
| Commit interativo | `npm run commit`                                                |

O `pre-commit` roda Prettier e ESLint nos arquivos do commit, e o `commit-msg` valida o Conventional
Commit. Os mesmos checks rodam no PR: [deploy.md](deploy.md#1-integração-contínua).

## 6. Problemas comuns

| Sintoma                                        | Causa provável                      | Solução                                                      |
| :--------------------------------------------- | :---------------------------------- | :----------------------------------------------------------- |
| `supabaseUrl is required` ao abrir a aplicação | `.env.local` ausente ou vazio       | Copie o `.example` e preencha com `npm run infra:status`     |
| `permission denied ... docker.sock`            | Usuário fora do grupo `docker`      | `sudo usermod -aG docker $USER` e reinicie a sessão          |
| `npm run dev` desiste de esperar o Supabase    | Containers não ficaram saudáveis    | `npm run infra:down`, depois `npm run dev`; confira o Docker |
| Porta 54321/54322/54323 em uso                 | Outra instância do Supabase rodando | `supabase stop --all` ou pare o projeto que ocupa a porta    |
| Testes do Supabase falham na conexão           | Supabase local parado               | `supabase start` antes de rodar                              |
