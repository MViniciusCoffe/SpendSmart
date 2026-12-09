# SpendSmart

Aplicação web pessoal de controle financeiro: receitas, despesas, categorias, saldo e dashboard.

O projeto atende a disciplina de **Testes de Software** do Bacharelado em Sistemas de Informação
(BSI) da UFRN.

[![Testes](https://github.com/MViniciusCoffe/SpendSmart/actions/workflows/test.yml/badge.svg)](https://github.com/MViniciusCoffe/SpendSmart/actions/workflows/test.yml)
[![Lint](https://github.com/MViniciusCoffe/SpendSmart/actions/workflows/lint.yml/badge.svg)](https://github.com/MViniciusCoffe/SpendSmart/actions/workflows/lint.yml)
[![SonarQube](https://github.com/MViniciusCoffe/SpendSmart/actions/workflows/sonar.yml/badge.svg)](https://github.com/MViniciusCoffe/SpendSmart/actions/workflows/sonar.yml)
[![Deploy de produção](https://github.com/MViniciusCoffe/SpendSmart/actions/workflows/deploy.yml/badge.svg)](https://github.com/MViniciusCoffe/SpendSmart/actions/workflows/deploy.yml)

---

## Sobre este repositório

O SpendSmart é um **monolito fullstack Next.js (App Router) com Supabase**, sem servidor HTTP
próprio. As rotas de API são funções serverless públicas em `src/app/api/` (`health`, `status`), e
não há código de assinatura ou validação de token: a sessão é inteira do Supabase Auth. A aplicação
não usa a chave secreta do Supabase (#75): o perfil é criado por trigger no cadastro e a conta é
excluída pela RPC `delete_own_account()`.

Um backend Node.js/Express existiu até o commit `2599ad9` e foi removido; o front-end migrou de
`pages/` (Pages Router) para `src/app/` (App Router). Tudo aqui descreve o código atual.

---

## Equipe

| Membro                           | Papel                   | GitHub                                                   |
| :------------------------------- | :---------------------- | :------------------------------------------------------- |
| José Samuel Silva Lima           | Gerente / Testador (QA) | [@José-Samuel-Lima](https://github.com/Jose-Samuel-Lima) |
| Marcus Vinícius de Souza Azevedo | Desenvolvedor principal | [@MViniciusCoffe](https://github.com/MViniciusCoffe)     |

---

## Como executar

O passo a passo completo (pré-requisitos e instalação do Docker e do Supabase CLI, variáveis de
ambiente, todas as suítes de teste, problemas comuns) está no
**[Manual de execução](docs/desenvolvimento/como-rodar.md)**.

Resumo, com Node.js 24+, Docker e Supabase CLI instalados:

```bash
npm install
supabase start                    # sobe Postgres + Auth + RLS + Studio locais
cp .env.local.example .env.local  # preencha com as chaves de 'npm run infra:status'
npm run dev                       # verifica/sobe a infra e inicia o Next.js
```

A aplicação responde em `http://localhost:3000`. Para os testes:

```bash
npm test                  # unidade (só Node.js)
npm run test:coverage     # unidade + cobertura
npm run test:integration  # integração com pg-mem (só Node.js)
npm run test:mutation     # testes de mutação (Stryker)
```

### Credenciais Supabase

O nome da chave pública é `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` — o Supabase renomeou a antiga
`anon` para `publishable`, e `ANON_KEY` não é mais válido.

`SUPABASE_SERVICE_ROLE_KEY` **não pode** ter prefixo `NEXT_PUBLIC_`. Com esse prefixo ela vira
parte do bundle enviado ao navegador e qualquer visitante ganha acesso à conta inteira. Desde a #75
nenhum arquivo de `src/` a lê (o `check-agents.js` bloqueia); no `.env.local` ela serve só aos
testes, que criam e apagam usuários no Supabase local.

---

## Estrutura

```text
SpendSmart/
  src/
    app/            páginas (App Router): dashboard, transactions, categories, settings,
                    login, register, about, contact, status
      api/          rotas serverless públicas: health (vida), status
      health/       /health: prontidão (banco + Auth, 200/503), alvo do smoke test pós-deploy
    components/
      ui/           design system: Button, Input, Card, Table, Tabs, Dropdown, ChartContainer...
      forms/        TransactionForm, CategoryForm
      feedback/     Toast, ConfirmDialog, EmptyState, LoadingSpinner, RouteError
      layout/       Header, Footer, PageContainer/PageHeader, AuthShell (login e cadastro)
      withAuth.js   guarda das páginas privadas
    contexts/       AuthContext (sessão e usuário) e ToastContext
    services/       camada de negócio: validação, mapeamento para DTO e de erros
    lib/            cliente Supabase (supabase.js), formatadores (utils/format.js), config
    styles/         globals.css e design-tokens.css (variáveis de cor, espaço, raio, sombra...)
  supabase/migrations/   schema do banco (.sql aplicados pelo Supabase CLI)
  infra/          Docker Compose do Postgres puro (sem RLS)
  tests/          suíte Jest — ver o estado real abaixo
  docs/           documentação
    devops/       relatórios de DevOps (T4) e de CI/CD (P5)
```

A separação de responsabilidades adotada:

| Camada      | Arquivo               | Responsabilidade                                                                |
| :---------- | :-------------------- | :------------------------------------------------------------------------------ |
| Interface   | `src/app/`            | React, validação de formulário, chamada ao service                              |
| Componentes | `src/components/`     | UI reutilizável; CSS Modules com os tokens de `design-tokens.css`               |
| Sessão      | `src/contexts/`       | `AuthContext` é a fonte única do usuário logado (Header, `withAuth`)            |
| Negócio     | `src/services/`       | Regra de negócio, validação, mapeamento para DTO, mensagem de erro em português |
| Cliente     | `src/lib/supabase.js` | Instância única do `createClient`                                               |
| API         | `src/app/api/`        | Rotas públicas de monitoramento (`health`, `status`), só com a chave pública    |

---

## Regras que não se negociam

1. **Supabase Auth é a única autenticação.** Não introduzir JWT próprio, cookie de sessão manual
   nem comparação de senha em SQL.
2. **`user_id` vem sempre da sessão, nunca do corpo da requisição.** referência:
   os `.eq("user_id", session.user.id)` de `src/services/categoryService.js` e
   `src/services/transactionService.js`.
3. **RLS é a última barreira, não a única.** Filtrar por `user_id` em toda leitura e escrita, além
   da política.
4. **Dinheiro é `numeric(12,2)` com `check (amount > 0)`.** Nunca float.
5. **`type` é `income` ou `expense` do banco até a interface.** O service e os DTOs usam esses
   valores; "Receita" e "Despesa" são só rótulos de exibição nos componentes.
6. **Nunca concatenar input em SQL.**
7. **Exclusão é lógica (`deleted_at`).** Uma categoria com transações pode ser excluída (US-009):
   as transações continuam no histórico e no dashboard, exibindo a categoria como "Nome (deletada)",
   e a categoria pode ser restaurada. Mudar o tipo de uma categoria com transações pede confirmação;
   o banco propaga o tipo às transações (FK composta com `ON UPDATE CASCADE`, #78, CA-008.03).
8. **Sem `alert`/`confirm`.** Feedback por toast e confirmações pelo `ConfirmDialog`.
9. **Sem chave secreta na aplicação** (#75). O que precisa de privilégio fica numa função
   `SECURITY DEFINER` do banco (`handle_new_user`, `delete_own_account`), chamada com a sessão do
   usuário. Rota de API nunca devolve a mensagem de erro interna ao cliente.
10. **Colunas explícitas nos services** (nem `select("*")` nem `.select()` vazio) e nada carregado de
    outra origem no navegador (a CSP com nonce bloqueia).

As demais convenções de código, com o motivo de cada uma, estão em
[Convenções de código](docs/arquitetura/convencoes-de-codigo.md).

---

## Estado real do projeto

| Item                                        | Estado                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| :------------------------------------------ | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Cadastro, login, logout, perfil             | Funcionando                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| Categorias: criar, listar, alterar, excluir | Funcionando, com exclusão lógica, contagem de usos e restauração                                                                                                                                                                                                                                                                                                                                                                                       |
| Transações: criar, listar, editar, excluir  | Funcionando — uma página com abas, seleção de linha e ações no cabeçalho da tabela                                                                                                                                                                                                                                                                                                                                                                     |
| Dashboard com gráficos                      | Funcionando                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| Excluir conta                               | Funcionando                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| Interface                                   | Toda em português, tema escuro, valores em R$ e datas em dd/mm/aaaa                                                                                                                                                                                                                                                                                                                                                                                    |
| Testes de unidade                           | **260 testes, 100% de linhas, ramos e funções em `src/services/`**                                                                                                                                                                                                                                                                                                                                                                                     |
| Testes de integração (pg-mem)               | **4 suítes, 27 testes** (constraints, FK, unicidade, FK composta de tipo e dono)                                                                                                                                                                                                                                                                                                                                                                       |
| Testes de integração (Supabase/RLS)         | **4 suítes, 42 testes** (`rls.test.js`: isolamento real entre 2 usuários; `categoryService.test.js`: o service real autenticado; `account.test.js`: trigger de perfil, RPC de exclusão e privilégios; `defaultCategories.test.js`: categorias padrão e backfill)                                                                                                                                                                                       |
| Testes de regressão                         | **12 suítes, 94 testes** (issues #10, #21, #11, #24, #32, #76, falha de rede, rota de status, prontidão `/health`, fuso, categoria deletada, `loading` do `AuthContext`, valor na edição de transação)                                                                                                                                                                                                                                                 |
| `npm test`                                  | **Passa** — 260/260                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Build de produção (`next build`)            | **Passa** — 17 rotas                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| CI no GitHub Actions                        | **7 workflows** — `test.yml` (unit, pg-mem, regressão, build de produção, `npm audit` de produção, RLS), `lint.yml` (com `check:agents`), `sonar.yml`, `mutation.yml`, `codeql.yml`, `deploy.yml` (produção com aprovação) e `release.yml`; Dependabot semanal                                                                                                                                                                                         |
| RLS aplicado e validado                     | **Validado** via `tests/integration/supabase/rls.test.js` (requer `supabase start` + `.env.local`)                                                                                                                                                                                                                                                                                                                                                     |
| Testes de front-end                         | **E2E com Playwright** (P3): ST-01 (cadastro e login), ST-02 (despesa), ST-04 (troca de usuário), US-003 (perfil), US-004 (excluir conta) e auditoria WCAG A/AA + `heading-order` das 6 telas (axe) e `/health` contra o Supabase local, 20 testes, no CI; sem testes de componente (#33 fechada como _not planned_: o E2E cobre o objetivo), com uma exceção em jsdom para o `AuthContext` ([tooling-decisions.md](docs/decisoes/ferramentas.md) §32) |
| Ambientes separados                         | **Sim** — Supabase local, projeto de Preview e projeto de Produção ([environments.md](docs/desenvolvimento/ambientes.md))                                                                                                                                                                                                                                                                                                                              |

### Defeitos conhecidos

| #                                                               | Problema                                                                                                                                       |
| :-------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------- |
| [#91](https://github.com/MViniciusCoffe/SpendSmart/issues/91)   | Cliente Supabase aceita sessão vinda da URL (`detectSessionInUrl` ligado sem uso): um link pode logar o navegador em outra conta               |
| [#103](https://github.com/MViniciusCoffe/SpendSmart/issues/103) | `/api/status` responde 200 com o banco ou o Auth fora do ar, e a CDN guarda a resposta por 30 s; monitoramento por código HTTP usa o `/health` |
| [#128](https://github.com/MViniciusCoffe/SpendSmart/issues/128) | A página `/status` fica presa no erro depois de uma falha passageira do `/api/status` (429, 500, rede); só recarregar resolve                  |

A [#91](https://github.com/MViniciusCoffe/SpendSmart/issues/91) foi encontrada por leitura de código em 2026-11-15; a [#103](https://github.com/MViniciusCoffe/SpendSmart/issues/103), ao planejar o smoke test pós-deploy, em 2026-11-18; a [#128](https://github.com/MViniciusCoffe/SpendSmart/issues/128), ao testar o limite de requisições do `/api/status` no navegador, em 2026-12-08.

Corrigidos e fechados (histórico em [`CHANGELOG.md`](CHANGELOG.md)):

- **Branch `fix/revisao-use-cases`** (teste de aceitação dos use cases pelo navegador, 2026-11-29,
  sem issue): abrir uma rota privada pela URL ou dar F5 levava ao `/dashboard` (corrida no `loading`
  do `AuthContext`, visível no `next dev`); Configurações abria com os campos vazios (CA-003.01,
  BUG-06 da iteração 1) e não deixava apagar o telefone; erros dos formulários de categoria e de
  transação sem `aria-invalid` nem ligação com o campo; valor `250` em vez de `250,00` na edição de
  transação. Testes: `tests/regression/authcontext-loading-race.test.js`,
  `tests/regression/amount-edit-format.test.js` e `tests/e2e/us-003-perfil.spec.js`. Relatório:
  [`docs/disciplina/aceitacao/acceptance-test-report-use-cases.md`](docs/disciplina/aceitacao/acceptance-test-report-use-cases.md).
- **PR #96** (#75): a chave de serviço saiu da aplicação. O perfil nasce do trigger
  `on_auth_user_created` na mesma transação do cadastro (falha no perfil não deixa conta no Auth,
  #25) e a exclusão de conta usa a RPC `delete_own_account()` pelo `profileService`.
- **PR #92** (#67, #76, #77): o cache de sessão reaproveitava o `user_id` do usuário anterior na
  mesma aba; o `AuthContext` passou a ouvir o `onAuthStateChange` (a proteção das rotas no servidor
  ficou sem plano enquanto nenhuma página buscar dado no servidor); `profileService` no padrão dos
  services. Testes: `tests/e2e/st-04-troca-usuario.spec.js` e
  `tests/regression/issue76-session-cache.test.js`.
- **PR #99** (#78): a FK composta `(category_id, user_id, type)` garante que a transação tem o tipo e
  o dono da categoria (IT-07); antes, só o service protegia isso.
- **PR #68** (`chore/tech-debt`): #8, #11, #20, #24, #48 a #54, #56 e #66.
- **PR #59** (front-end): #6, #7, #13, #22, #23, #32 e #43.

### Sobre o RLS

As políticas só são criadas quando `auth.users` existe
(`supabase/migrations/1790304277000_create_financial_schema.sql:58`). No
PostgreSQL local (Docker Compose) essa tabela não existe, portanto **o RLS não é aplicado ali**.
Com **Supabase CLI** (`supabase start`), o RLS é real e o isolamento entre dois usuários **é testado**
em `tests/integration/supabase/rls.test.js` (12 testes cobrindo leitura/escrita cross-user).
O teste requer `.env.local` preenchido e `supabase start` rodando; no CI, o job `rls` do `test.yml`
executa a suíte contra o Supabase local.

---

## Documentação

Cada assunto tem um único documento canônico. Não há duas fontes para o mesmo fato.

Os identificadores RF01 a RF16, RNF01 a RNF07 e US-001 a US-016 vêm dos documentos da disciplina.
As versões `.docx` desses documentos não são versionadas: o conteúdo relevante está reescrito nos
arquivos abaixo, em Markdown.

### Requisitos e testes

| Documento                                                                                  | Conteúdo                                                                               |
| :----------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------- |
| [Documento de Visão](docs/produto/visao.md)                                                | Escopo, personas, RF01-RF16, RNF01-RNF07, riscos e equipe                              |
| [User Stories](docs/produto/user-stories.md)                                               | `US-001` a `US-016`, derivadas de RF01 a RF16, com critérios de aceitação              |
| [Plano de testes](docs/testes/plano-de-testes.md)                                          | Níveis de teste, 10 casos de integração, matriz US/RF, riscos, papéis                  |
| [Plano de teste das iterações 1, 2 e 3](docs/disciplina/iteracoes/test-plan-iterations.md) | 31 casos de teste com passos, dados de entrada, resultado esperado e sintaxe Gherkin   |
| [Relatório da P3](docs/disciplina/p3/relatorio-testes-sistema-ia.md)                       | E2E (Playwright), teste instrumental por IA, auditoria de usabilidade e acessibilidade |
| [Testes de mutação](docs/testes/mutacao.md)                                                | Stryker em `services/`: score 97,12%, evolução por rodada e mutantes aceitos           |
| [Estado atual dos testes](docs/disciplina/test-state-report.md)                            | Registro histórico do diagnóstico inicial dos testes (estado atual: seção acima)       |

### Planejamento de iterações

| Documento                                                         | Conteúdo                                                             |
| :---------------------------------------------------------------- | :------------------------------------------------------------------- |
| [Plano de iterações](docs/disciplina/iteracoes/iteration-plan.md) | 6 iterações no semestre, com distribuição de US por membro e período |
| [Plano da iteração 1](docs/disciplina/iteracoes/iteration-1.md)   | Tarefas detalhadas, cronograma e critérios de entrada/saída (I1)     |

### Arquitetura e dados

| Documento                                                            | Conteúdo                                                                       |
| :------------------------------------------------------------------- | :----------------------------------------------------------------------------- |
| [Convenções de código](docs/arquitetura/convencoes-de-codigo.md)     | Services, páginas, CSP, rotas de API e o que o `check:agents` bloqueia         |
| [Esquema do banco](docs/arquitetura/banco-de-dados.md)               | Tabelas, constraints, índices, 3FN, RLS, privilégios, limites conhecidos       |
| [Opções de arquitetura](docs/arquitetura/arquitetura.md)             | ADR de 2026-09-22: as opções avaliadas e a adotada                             |
| [Migrações futuras](docs/disciplina/future-migrations.md)            | Propostas em SQL para `profiles` em inglês, `updated_at` e coerência de `type` |
| [Infraestrutura local](docs/desenvolvimento/infraestrutura-local.md) | Docker Compose, comandos e o que o Postgres local não valida                   |

### Operação

| Documento                                                              | Conteúdo                                                                      |
| :--------------------------------------------------------------------- | :---------------------------------------------------------------------------- |
| [Manual de execução](docs/desenvolvimento/como-rodar.md)               | Instalação, configuração, execução da aplicação e de todas as suítes de teste |
| [Ambientes](docs/desenvolvimento/ambientes.md)                         | Matriz de ambientes, variáveis, o problema do `npm run dev`                   |
| [SonarQube](docs/decisoes/sonarqube.md)                                | Análise estática no LABENS: escopo medido, cobertura, resultado e pendências  |
| [Política de segurança](SECURITY.md)                                   | Como reportar vulnerabilidade (reporte privado do GitHub) e o escopo          |
| [Decisões de ferramenta](docs/decisoes/ferramentas.md)                 | Por que cada versão foi escolhida: ESLint 9, Jest, Husky, escopo do Sonar     |
| [Relatório de DevOps (T4)](docs/disciplina/devops/relatorio-devops.md) | T4: fundamentação, CI/CD, Quality Gate e smoke test                           |
| [Relatório de CI/CD (P5)](docs/disciplina/devops/relatorio-ci-cd.md)   | P5: arquitetura da esteira, Quality Gate, ambientes e evidências              |

### CI/CD e implantação (P5)

- **Aplicação publicada:** <https://spend-smart-lilac.vercel.app/>
- **Prontidão (`/health`):** <https://spend-smart-lilac.vercel.app/health>
- **Pipeline de produção:** [Deploy de produção](https://github.com/MViniciusCoffe/SpendSmart/actions/workflows/deploy.yml)
- **Build de produção na CI:** [Testes](https://github.com/MViniciusCoffe/SpendSmart/actions/workflows/test.yml) (job `test`, etapa `Verificar build de produção`)
- **SonarQube do LABENS:** <http://labens.dct.ufrn.br/sonarqube/dashboard?id=spendsmart>
- **Issues:** [projeto #107](https://github.com/MViniciusCoffe/SpendSmart/issues/107) e [disciplina #609](https://github.com/tacianosilva/bsi-tasks/issues/609)
- **PRs de entrega:** [#108](https://github.com/MViniciusCoffe/SpendSmart/pull/108) e [#2](https://github.com/Jose-Samuel-Lima/bsi-tasks/pull/2)

Os detalhamentos estão em [docs/disciplina/devops/](docs/disciplina/devops):
[relatório de DevOps](docs/disciplina/devops/relatorio-devops.md) (T4) e
[relatório de CI/CD](docs/disciplina/devops/relatorio-ci-cd.md) (P5).

## Scripts principais

| Script                     | Comando                                         | Quando usar                                                 |
| -------------------------- | ----------------------------------------------- | ----------------------------------------------------------- |
| `npm run dev`              | `node scripts/dev.js`                           | **Padrão** — sobe a infra se preciso e inicia o Next        |
| `npm run infra:up`         | `supabase start`                                | Só sobe infra (já tem `.env.local`)                         |
| `npm run next:dev`         | `next dev`                                      | Next.js só (infra já rodando)                               |
| `npm run infra:down`       | `supabase stop`                                 | Para infra                                                  |
| `npm run infra:reset`      | `supabase db reset`                             | Recria banco + migrations (**apaga os dados**)              |
| `npm run infra:studio`     | `supabase studio`                               | Abre dashboard local                                        |
| `npm run infra:status`     | `supabase status`                               | Mostra URLs e chaves                                        |
| `npm run services:up`      | `docker compose up -d --wait`                   | Postgres puro (sem RLS)                                     |
| `npm run migrations:new`   | `supabase migration new`                        | Cria migration `.sql` com timestamp                         |
| `npm run migrations:up`    | `supabase migration up --local`                 | Aplica as migrations pendentes no banco local               |
| `npm run migrations:list`  | `scripts/db-migrations.js list --target ...`    | Histórico de migrations num banco remoto/compose            |
| `npm run migrations:push`  | `scripts/db-migrations.js push --target ...`    | Aplica migrations (dry-run sem `--apply`)                   |
| `npm run test`             | `jest tests/unit`                               | Testes unitários                                            |
| `npm run test:integration` | `jest tests/integration/postgres --runInBand`   | Integração pg-mem                                           |
| `npm run test:regression`  | `jest tests/regression`                         | Testes de regressão (também no CI)                          |
| `npm run test:e2e`         | `playwright test`                               | E2E e acessibilidade (build + Supabase local)               |
| `npm run test:e2e:ui`      | `playwright test --ui`                          | Modo interativo: escolhe o teste e vê cada passo com a tela |
| `npm run test:e2e:headed`  | `playwright test --headed`                      | Abre o Chromium e mostra o teste rodando ao vivo            |
| `npm run demo`             | `node scripts/demo.js`                          | Use cases US-001 a US-016 no navegador; `--ajuda` explica   |
| `npm run demo:relatorio`   | `playwright show-report playwright-report/demo` | Relatório da última demonstração, critério por critério     |
| `npm run test:load`        | `node scripts/load.js`                          | Carga e estresse das checagens de saúde (k6 no Docker)      |
| `npm run test:all`         | unit + pg-mem + regressão + RLS                 | Todos os testes                                             |
| `npm run build`            | `next build`                                    | Build de produção (o mesmo que a Vercel roda)               |
| `npm run test:mutation`    | `stryker run`                                   | Testes de mutação em `services/`                            |

---

## Trabalho acadêmico em andamento

Issues abertas:

| #                                                             | Assunto                                                                | Prioridade |
| :------------------------------------------------------------ | :--------------------------------------------------------------------- | :--------- |
| [#91](https://github.com/MViniciusCoffe/SpendSmart/issues/91) | Fixação de sessão por link (sessão na URL)                             | Alta       |
| [#82](https://github.com/MViniciusCoffe/SpendSmart/issues/82) | Achados restantes da auditoria de acessibilidade (fecha com o PR #101) | Média      |
| [#9](https://github.com/MViniciusCoffe/SpendSmart/issues/9)   | Exibição de histórico temporal                                         | Baixa      |
| [#5](https://github.com/MViniciusCoffe/SpendSmart/issues/5)   | Sincronia de estado (SWR/React Query)                                  | Baixa      |
| [#4](https://github.com/MViniciusCoffe/SpendSmart/issues/4)   | Paginação e infinite scroll                                            | Baixa      |

Resolvidos pela frente de testes, CI e SonarQube: #2, #10, #15, #16, #17, #18, #19, #21, #25, #26, #29, #30, #31.
Resolvidos pela frente de front-end: #6, #7, #13, #22, #23, #32, #43.

---

## Commits

Conventional Commits, com a descrição em português e validados pelo commitlint no `commit-msg`:

```text
feat:  fix:  refactor:  perf:  style:  test:  docs:  build:  ci:  chore:  revert:
```

- Primeira linha e **cada linha** do corpo com até 100 caracteres; corpo longo é quebrado em várias
  linhas. `npm run commit` (commitizen) já quebra sozinho.
- O corpo explica o _porquê_, não o _o que_, e diz como a mudança foi verificada.
- **Regra dura:** não misturar migração de banco, refatoração visual e infra no mesmo commit.

Tipos, limites e exemplo: [docs/arquitetura/convencoes-de-codigo.md](docs/arquitetura/convencoes-de-codigo.md#commits).
