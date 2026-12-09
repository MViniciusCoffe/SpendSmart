# Ambientes

Matriz de ambientes, variáveis e fluxo de migrations. Este documento é a referência única: o
`README.md` e os demais arquivos de `docs/` apontam para cá em vez de repetir estas tabelas.

> **Estado atual (2026-11-04):** desenvolvimento, Preview e Produção usam bancos separados
> (issue [#20](https://github.com/MViniciusCoffe/SpendSmart/issues/20)). Até 2026-11-03 havia um
> único projeto Supabase servindo os três; ver §8 para o que mudou e por quê.

---

## 1. Matriz de ambientes

| Ambiente                 | Banco                                     | Região                   | Onde roda o Next.js                      | Arquivo de variáveis                    |
| ------------------------ | ----------------------------------------- | ------------------------ | ---------------------------------------- | --------------------------------------- |
| **Local**                | Supabase CLI (`supabase start`)           | máquina do desenvolvedor | `npm run dev`                            | `.env.local`                            |
| **Testes (CI)**          | pg-mem (em memória) e Supabase CLI no job | runner do GitHub Actions | — (só Jest)                              | nenhum (o job `rls` gera as chaves)     |
| **Preview**              | Projeto Supabase `spsm-preview`           | us-east-1 (N. Virginia)  | Vercel, qualquer branch que não é `main` | painel da Vercel, escopo **Preview**    |
| **Produção**             | Projeto Supabase `spsm-prod`              | sa-east-1 (São Paulo)    | Vercel, branch `main`                    | painel da Vercel, escopo **Production** |
| **Postgres puro (opc.)** | PostgreSQL 16 do `infra/compose.yaml`     | máquina do desenvolvedor | —                                        | nenhum (credenciais fixas do compose)   |

Por que São Paulo para Produção: os serviços em `src/services/` rodam no navegador e falam direto
com o Supabase, então a latência que o usuário sente é usuário → Supabase. Os usuários estão no
Brasil. As funções da Vercel (rotas de `src/app/api/`) estão configuradas na região `gru1`
(São Paulo) pelo mesmo motivo; essa configuração vale para o projeto inteiro da Vercel, então as
rotas de API das Previews também rodam em `gru1`, a ~120 ms do banco de Preview. Aceitável para
um ambiente de teste.

### O modelo de deploy da Vercel

O projeto está publicado em <https://spend-smart-lilac.vercel.app/>. A Vercel tem pipeline
próprio, separado do GitHub Actions: o que aparece no GitHub são _checks_ reportando o build. A
Vercel escolhe o ambiente pelo nome da branch:

| Branch         | Resultado                                                       |
| -------------- | --------------------------------------------------------------- |
| `main`         | **Production**, no domínio `spend-smart-lilac.vercel.app`       |
| Qualquer outra | **Preview**, em URL própria por branch/commit, banco de Preview |

O repositório é público: qualquer branch aberta aqui gera uma Preview com acesso de serviço ao
banco de **Preview**. Desde a separação, isso expõe só dados de teste, nunca os de Produção.

---

## 2. Variáveis de ambiente

| Variável                               | Lida em                                                 | Local (`.env.local`)     | Preview (Vercel)         | Produção (Vercel)        | Sensível?                  |
| -------------------------------------- | ------------------------------------------------------- | ------------------------ | ------------------------ | ------------------------ | -------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`             | `src/lib/supabase.js`, rotas de `src/app/api/`          | `http://127.0.0.1:54321` | URL do `spsm-preview`    | URL do `spsm-prod`       | Não                        |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | `src/lib/supabase.js`, rotas de `src/app/api/`          | `supabase status`        | chave do `spsm-preview`  | chave do `spsm-prod`     | Não (vai para o navegador) |
| `SUPABASE_SERVICE_ROLE_KEY`            | só os testes (`tests/helpers/`, `tests/e2e/support/`)   | `supabase status`        | não existe (removida)    | não existe (removida)    | **Sim**                    |
| `DATABASE_URL`                         | só `scripts/db-migrations.js`, via `.env.<alvo>.remote` | —                        | **não existe na Vercel** | **não existe na Vercel** | **Sim**                    |
| `TEST_DATABASE_URL`                    | `tests/integration/db.js` (opcional, ver §6)            | não definir por padrão   | —                        | —                        | Não (banco local)          |

- **Chave pública:** chama-se `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. O Supabase renomeou a antiga
  `anon` para `publishable` (troca no commit `e70e163`); `ANON_KEY` não é lido.
- **Chave secreta:** `SUPABASE_SERVICE_ROLE_KEY` **nunca** leva prefixo `NEXT_PUBLIC_` — com ele, ela
  seria embutida no bundle do navegador.
- **A aplicação não usa a chave secreta** (#75). O perfil é criado pelo trigger
  `on_auth_user_created` e a exclusão de conta pela RPC `delete_own_account()`
  (`20261117144356_create_profile_trigger_and_delete_own_account.sql`); o `check-agents.js` recusa a
  variável em `src/`. No `.env.local` e no job `rls` do CI ela continua: os testes de integração e E2E
  criam e apagam usuários do Supabase local com ela.
- **Ordem da troca (#75):** aplicar a migration na Preview (`migrations:push -- --target preview
--apply`) antes de testar o cadastro no deploy da branch, que já não tem as rotas; na Produção o
  `deploy.yml` aplica a migration antes do deploy. Depois do deploy de Produção, a variável foi
  apagada da Vercel nos dois escopos (2026-11-17).
- **Janela da troca (aceita em 2026-11-17).** Entre a migration aplicada e o código novo no ar, o
  `/api/createProfile` antigo ainda roda: o trigger já criou o perfil, o insert da rota falha com
  `23505` e o rollback da #25 apaga o usuário recém-cadastrado. Na Produção a janela é o intervalo
  entre os dois passos do `deploy.yml` (se o deploy falhar, o cadastro fica quebrado até corrigir);
  na Preview, qualquer deploy de outra branch com o código antigo perde todo cadastro depois do
  `--apply`. Por isso: não usar Previews antigas depois de aplicar a migration na Preview.
- **`DATABASE_URL` não vai para a Vercel.** Nenhum código da aplicação a lê; mantê-la no painel só
  guardaria uma senha de banco (que ignora o RLS) num lugar que não precisa dela.

---

## 3. Arquivos de ambiente

| Arquivo                  | Versionado | Lido por                                       | Conteúdo                                       |
| ------------------------ | ---------- | ---------------------------------------------- | ---------------------------------------------- |
| `.env.local.example`     | sim        | — (modelo)                                     | as 3 variáveis do Supabase local               |
| `.env.local`             | não        | Next.js (`next dev`), Jest (`tests/setup.js`)  | chaves do `supabase status`                    |
| `.env.remote.example`    | sim        | — (modelo)                                     | `DATABASE_URL` com placeholders                |
| `.env.production.remote` | não        | `scripts/db-migrations.js --target production` | `DATABASE_URL` do `spsm-prod` (Session pooler) |
| `.env.preview.remote`    | não        | `scripts/db-migrations.js --target preview`    | `DATABASE_URL` do `spsm-preview`               |

- O `.gitignore` bloqueia `.env*` e libera só `.env.example`, `.env.local.example` e
  `.env.remote.example`.
- **Os arquivos `.remote` têm nome que o Next.js não carrega** (ele só lê `.env`, `.env.local`,
  `.env.<modo>` e `.env.<modo>.local`). A aplicação nunca vê credenciais remotas.
- **Não existe mais `.env.development`.** O Next.js o carregaria como fallback quando falta o
  `.env.local`, e ele já guardou as credenciais de produção (issue #20). O `scripts/dev.js` se recusa
  a iniciar se encontrar um.
- **Quem precisa de quê:** um contribuidor precisa só do `.env.local`. Os arquivos `.remote` são de
  quem aplica migrations nos bancos remotos. Para dar esse acesso a alguém, convide a pessoa para a
  organização no Supabase em vez de enviar o arquivo: o acesso pode ser revogado sem rotacionar nada.

---

## 4. Local (Supabase CLI) — o único ambiente de desenvolvimento

```bash
supabase start                    # Postgres + Auth + Kong + Studio em containers
npm run infra:status              # URL e chaves locais
cp .env.local.example .env.local  # preencha com a saída do infra:status
npm run dev                       # verifica o .env.local, sobe a infra se preciso, inicia o Next.js
```

O `scripts/dev.js` recusa iniciar se: o `.env.local` não existe; o `NEXT_PUBLIC_SUPABASE_URL` dele
não é `127.0.0.1`/`localhost`; ou existe um `.env.development`. Assim o desenvolvimento não aponta
para um banco remoto por engano.

| Comando                | Efeito                                                                          |
| ---------------------- | ------------------------------------------------------------------------------- |
| `npm run infra:up`     | `supabase start` — as migrations são aplicadas na criação                       |
| `npm run infra:reset`  | `supabase db reset` — **apaga os dados**, recria o banco e aplica as migrations |
| `npm run infra:status` | URLs e chaves locais                                                            |
| `npm run infra:studio` | Studio local (porta 54323)                                                      |
| `npm run infra:down`   | `supabase stop` (preserva os volumes)                                           |

---

## 5. Migrations

### 5.1 Uma ferramenta, um formato

As migrations são **apenas** os arquivos `supabase/migrations/<timestamp>_<nome>.sql`, aplicados
pelo **Supabase CLI** em todos os alvos. Cada banco guarda o próprio histórico em
`supabase_migrations.schema_migrations`. O `node-pg-migrate` e as migrations `.js` foram removidos
em 2026-11-04 (ver [tooling-decisions.md](../decisoes/ferramentas.md), entrada 28).

| Alvo                    | Comando                                                                |
| ----------------------- | ---------------------------------------------------------------------- |
| Supabase local          | `npm run migrations:up` (pendentes) ou `npm run infra:reset` (do zero) |
| Preview                 | `npm run migrations:push -- --target preview [--apply]`                |
| Produção                | `npm run migrations:push -- --target production [--apply]`             |
| Postgres puro (compose) | `npm run migrations:push -- --target docker [--apply]`                 |
| Ver histórico           | `npm run migrations:list -- --target <alvo>`                           |
| Criar migration         | `npm run migrations:new -- <nome>`                                     |

O `scripts/db-migrations.js` exige `--target` (não há alvo padrão), faz **dry-run** a menos que
receba `--apply`, e mesmo com `--apply` o CLI ainda pede confirmação `Y/n`.

**O dry-run não testa a migration.** Ele só compara os timestamps de `supabase/migrations/` com a
tabela de histórico do banco e lista as versões que faltam; o SQL não é executado. Uma migration com
erro de sintaxe ou constraint quebrada passa no dry-run. O SQL se testa assim:

| Verificação                         | O que pega                                                                   | Dados locais |
| ----------------------------------- | ---------------------------------------------------------------------------- | ------------ |
| `npm run test:integration` (pg-mem) | O que o pg-mem aceita: tabelas, constraints, FKs (monta o schema dos `.sql`) | Não toca     |
| `npm run migrations:up`             | O SQL real, com RLS, grants e triggers, aplicando só as migrations pendentes | Preserva     |
| `npm run infra:reset`               | A sequência inteira do zero, como num ambiente novo                          | **Apaga**    |
| `migrations:push` (dry-run)         | Quais versões faltam na Preview/Produção (somente leitura)                   | Não toca     |

### 5.2 Fluxo de uma mudança de schema

```bash
npm run migrations:new -- add_algo              # cria supabase/migrations/<timestamp>_add_algo.sql
# escreva o SQL; tudo que referencia auth.users vai dentro de IF to_regclass('auth.users') IS NOT NULL
npm run migrations:up                            # aplica só as pendentes no banco local (preserva dados)
npm run test:integration                         # pg-mem monta o schema a partir dos .sql
npm run test:integration:supabase                # RLS real no Supabase local
npm run infra:reset                              # antes do PR: aplica tudo do zero (APAGA os dados locais)
npm run migrations:push -- --target preview      # dry-run: lista as versões que serão aplicadas
npm run migrations:push -- --target preview --apply
# teste a Preview da branch; no merge em main, o workflow de deploy aplica em Produção (§10)
```

Regras:

- **Nunca editar** o SQL de uma migration já aplicada em Preview ou Produção: o CLI compara só a
  versão (o timestamp), então a mudança nunca chegaria aos bancos remotos. Crie uma nova.
- **Não existe `down`.** O Supabase CLI executaria uma seção `-- Down Migration` como SQL comum. Para
  desfazer, escreva uma migration nova que reverte.
- Enquanto a migration ainda não saiu da sua máquina, dá para corrigir o SQL e rodar
  `npm run infra:reset`: o `migrations:up` não reaplica uma versão que já está no histórico local.
- Toda migration precisa rodar também num Postgres sem `auth.users` (o alvo `docker` e o pg-mem
  dos testes): por isso o guard `to_regclass`.

### 5.3 Rede

As conexões de migration usam a porta 5432 do _Session pooler_ do Supabase. **A rede da UFRN
bloqueia saídas para a porta 5432** (só 80/443 passam): rode os comandos remotos em outra rede
(roteador de casa, roteamento pelo celular). A conexão direta `db.<ref>.supabase.co` é só IPv6 no
plano gratuito; use o pooler.

---

## 6. Testes

| Suíte                               | Banco                                                         |
| ----------------------------------- | ------------------------------------------------------------- |
| `npm test` (unidade)                | nenhum (Supabase mockado)                                     |
| `npm run test:integration`          | **pg-mem**, com schema montado de `supabase/migrations/*.sql` |
| `npm run test:integration:supabase` | Supabase local (`supabase start` + `.env.local`)              |
| CI (`test.yml`)                     | pg-mem no job principal; Supabase CLI efêmero no job `rls`    |

> ⚠️ **`TEST_DATABASE_URL` troca o pg-mem por um Postgres real, e os testes de integração apagam
> `auth.users`, `categories` e `transactions` no `beforeEach`.** O `tests/setup.js` carrega o
> `.env.local`, então deixar `TEST_DATABASE_URL` definido lá faz `npm run test:integration` apagar
> os dados do Supabase local a cada execução (aconteceu em 2026-11-04). Mantenha a linha comentada e
> passe a variável só na linha de comando, apontando para um banco descartável.

---

## 7. Configuração dos projetos Supabase remotos

O que precisa estar igual nos dois projetos (e o que a aplicação quebra se não estiver):

| Configuração (painel)                                     | Valor                       | Por quê                                                                                                      |
| --------------------------------------------------------- | --------------------------- | ------------------------------------------------------------------------------------------------------------ |
| Authentication → Email → **Confirm email**                | **desligado**               | `authService.registerUser` exige sessão logo após o `signUp`; com confirmação ligada o cadastro falha        |
| Authentication → **Minimum password length**              | 6                           | igual ao `config.toml` local e ao validador do front-end (#43)                                               |
| Authentication → URL Configuration → **Site URL**         | URL da Vercel do ambiente   | links de e-mail do Auth                                                                                      |
| Authentication → **Redirect URLs** (só Preview)           | curinga das URLs de Preview | cada Preview tem URL própria                                                                                 |
| Postgres                                                  | 17                          | igual ao `major_version` do `supabase/config.toml`                                                           |
| Database → **Automatically expose new tables** (Produção) | desligado                   | os `GRANT`s vêm da migration `1790304277043_add-rbac-permissions.sql`; tabela nova só é exposta de propósito |

Plano gratuito: 2 projetos ativos por organização (os dois estão em uso), e projeto sem atividade
por ~7 dias é pausado — reative pelo painel.

---

## 8. Histórico: o ambiente único (até 2026-11-03)

Até a separação, um único projeto Supabase (o atual `spsm-preview`) era desenvolvimento, Preview e
Produção ao mesmo tempo, e o `.env.development` local guardava a `DATABASE_URL` e a
`SUPABASE_SERVICE_ROLE_KEY` dele. Consequências que motivaram a issue #20:

- Qualquer Preview — gerada por qualquer branch deste repositório público — tinha acesso de serviço
  ao banco real.
- Os scripts de migration (`migrations:up`/`down`/`supabase:up`, todos lendo `.env.development`)
  apontavam para produção; o `migrations:down` revogaria os `GRANT`s e derrubaria a aplicação.
- Sem `.env.local`, o `next dev` carregaria silenciosamente as credenciais de produção.

O que foi feito: Produção ganhou um projeto novo (`spsm-prod`, com schema aplicado por
`supabase db push` e histórico limpo); o projeto antigo virou Preview e teve chave secreta e senha
rotacionadas e o histórico de migrations registrado com `supabase migration repair` (o schema já
estava completo); a `DATABASE_URL` saiu da Vercel; as credenciais remotas foram para arquivos
`.env.*.remote` que o Next.js não lê. Nenhum segredo esteve no histórico do git (verificado em
2026-11-04 em todos os commits).

Em 2026-11-05 o drift da Preview foi removido pelo SQL Editor: três políticas `SELECT` criadas à mão
no painel (`Permitir leitura ...`, redundantes com as `*_owner_policy`) e a tabela
`public.pgmigrations` do node-pg-migrate. Verificado com uma consulta somente leitura nos dois
projetos remotos: Preview e Produção têm as mesmas 3 tabelas e as mesmas 3 políticas.

### Pendências conhecidas

- **Remover a `SUPABASE_SERVICE_ROLE_KEY` da Vercel** depois do deploy de Produção da #75 (as rotas
  que a usavam saíram; ver §2).

---

## 9. Checklist de mudança de ambiente

Ao criar ou destruir um ambiente:

- [ ] Arquivo `.example` correspondente versionado, sem segredo
- [ ] Variáveis documentadas na §2, com o escopo da Vercel
- [ ] Configurações da §7 replicadas no projeto Supabase
- [ ] `npm run migrations:list -- --target <alvo>` mostra todas as versões aplicadas
- [ ] RLS ativo e as três `*_owner_policy` presentes (`select * from pg_policies`)
- [ ] Isolamento entre dois usuários exercitado antes de qualquer uso real
- [ ] Nenhuma variável `NEXT_PUBLIC_` carregando segredo

---

## 10. Deploy de produção (issue #48)

A Produção só recebe código pelo workflow `.github/workflows/deploy.yml`. O `vercel.json` desliga o
deploy automático da Vercel para a `main` (`git.deploymentEnabled.main: false`); as Previews das
outras branches continuam automáticas.

Num push para a `main` (ou manualmente, em _Actions → Deploy de produção → Run workflow_):

1. **CI completa** (`lint`, `tests`, `sonar`): os mesmos workflows que o PR exige, chamados pelo
   `deploy.yml` no commit da `main` (`workflow_call`): ESLint, Prettier e `check-agents`; unitários,
   pg-mem e regressão; `npm audit`; RLS e E2E contra o Supabase local; Quality Gate do SonarQube.
   Qualquer falha impede o deploy.
2. **`production`:** espera a **aprovação** de um revisor do environment `production` do GitHub.
   Aprovado, roda `supabase db push --dry-run` (lista no log o que vai ser aplicado), aplica as
   migrations e só então faz `vercel deploy --prod --env APP_COMMIT_SHA=<commit>`. Se a migration
   falhar, o deploy não acontece e a Produção continua com o código anterior.
3. **`smoke-test`:** chama `https://spend-smart-lilac.vercel.app/health` até 6 vezes, com 10 s entre
   as tentativas, e só passa com HTTP 200 **e** o `commit` igual ao publicado (§10.2).

**A Preview não muda:** deploy automático por branch, com as variáveis do escopo _Preview_ da
Vercel, e migrations aplicadas à mão (`npm run migrations:push -- --target preview --apply`, §5.2).
Não foi automatizada porque o banco de Preview é um só para todas as branches: uma migration de uma
branch em andamento chegaria à Preview de todas as outras.

A aprovação é a decisão humana que o `--apply` manual representava: ninguém aplica migration em
Produção sem alguém olhar o dry-run. O build roda na Vercel, com as variáveis do painel (inclusive
as _Sensitive_, que o `vercel pull` não consegue ler).

**Não existe rollback de migration** (§5.2): desfazer é uma migration nova. Como o deploy roda alguns
minutos depois da migration, toda migration precisa ser compatível com o código que ainda está no
ar (adicionar antes de remover; remover coluna só depois que nenhum código a usa).

### 10.1 Configuração (uma vez, antes do primeiro merge com o `vercel.json`)

Sem isso, o merge desliga o deploy automático e o workflow falha por falta de secrets: a Produção
fica parada no último deploy até a configuração.

1. GitHub → _Settings → Environments → New environment_ `production`:
   - _Required reviewers_: os mantenedores;
   - _Deployment branches_: só `main`.
2. Secrets **do environment** (não do repositório, para só esse job enxergar):

   | Secret                 | Valor                                                                                                     |
   | :--------------------- | :-------------------------------------------------------------------------------------------------------- |
   | `SUPABASE_PROD_DB_URL` | A mesma `DATABASE_URL` do `.env.production.remote` (Session pooler, porta 5432)                           |
   | `VERCEL_TOKEN`         | Vercel → _Account Settings → Tokens_, escopo do time do projeto                                           |
   | `VERCEL_ORG_ID`        | `orgId` em `.vercel/repo.json` (ou `project.json`, conforme a versão do CLI), depois de `npx vercel link` |
   | `VERCEL_PROJECT_ID`    | `id` do projeto no mesmo arquivo (`projectId` no `project.json`); também em _Settings → General_          |

O `npx vercel link` também grava um `VERCEL_OIDC_TOKEN` no `.env.local` e acrescenta `.env*` ao
`.gitignore`. Os dois são desnecessários aqui: remova a linha do token e a do `.gitignore` (ela
anula as exceções `!.env.*.example` que vêm antes).

3. Rodar o workflow uma vez por _Run workflow_ e conferir no log o dry-run e a URL de produção.

A `SUPABASE_PROD_DB_URL` ignora o RLS, como a `DATABASE_URL`: fica só no environment protegido, e
continua fora da Vercel. Os runners do GitHub alcançam a porta 5432 (o bloqueio é da rede da UFRN).

### 10.2 Smoke test e rollback manual

O `smoke-test` confere que a Produção está saudável (banco e Auth no ar) e que é a versão que o
pipeline acabou de publicar. Motivos: [tooling-decisions.md §31](../decisoes/ferramentas.md#31-smoke-test-pós-deploy-no-health-conferindo-o-commit-publicado).
O log mostra o código HTTP, o commit e o corpo de cada tentativa.

**Se falhar, o pipeline fica vermelho e nada é desfeito sozinho.** As migrations já foram aplicadas
antes do deploy, e voltar o código por reflexo deixaria a versão antiga sobre o schema novo. Antes de
voltar:

1. Ler o corpo no log: `checks.database`/`checks.auth` em `"fail"` aponta o Supabase; HTTP 200 com
   commit diferente aponta o domínio ainda na versão antiga (passo 4).
2. Conferir se a versão anterior funciona com o schema atual (migrations compatíveis, §10).
3. Voltar, se for o caso: Vercel → _Deployments_ → deploy anterior → _Instant Rollback_, ou
   `npx vercel@65.2.0 rollback <url-do-deploy-anterior> --token <token>`. Corrigir na `main` por PR,
   como qualquer mudança.
4. **Depois de um rollback, a Vercel para de mover o domínio de produção para os deploys novos.** O
   próximo `deploy.yml` publica, mas o domínio fica na versão antiga, e o `smoke-test` falha com o
   commit diferente: é o comportamento esperado, não um defeito do teste. Para voltar ao normal,
   promover o deploy corrigido (_Deployments_ → deploy → _Promote_, ou `vercel promote <url>`) e rodar
   o job `smoke-test` de novo (_Re-run jobs_), sem publicar outra vez.

### 10.3 Proteção da `main` (2026-11-18)

GitHub → _Settings → Branches_ → regra da `main` (aplicada pelo `gh api` em 2026-11-18):

- **PR obrigatório**, sem aprovação mínima (equipe de duas pessoas; quem revisa é a CI). Ninguém
  faz push direto na `main`.
- **Checks obrigatórios:** `lint`, `test`, `audit`, `rls + e2e` e `sonar`. O `mutation` fica de fora
  porque só roda quando o PR mexe em `src/services/` ou nos testes; obrigatório, travaria os outros
  PRs esperando um check que nunca vem. O `sonar` pulado nos PRs do Dependabot conta como aprovado.
- **`strict` desligado:** a branch não precisa estar atualizada com a `main` para o merge (evita
  rebase em todo PR de release do release-please). O commit resultante passa pela CI completa de
  novo no `deploy.yml` antes da produção.
- **Vale também para administradores** (`enforce_admins`), sem force push nem exclusão da `main`.

O Quality Gate do SonarQube é bloqueante ([sonarqube.md](../decisoes/sonarqube.md) §6): com o LABENS fora do ar, o
`sonar` falha e trava todo merge. **Saída de emergência:** um administrador desliga temporariamente a
exigência do check `sonar` (ou o _Include administrators_) na regra, faz o merge e religa, registrando
o motivo no PR. O deploy continua exigindo o `sonar` verde no `deploy.yml`; com o LABENS fora, a
produção espera.
