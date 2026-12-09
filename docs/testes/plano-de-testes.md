# Plano de testes

Plano Geral de Testes (PTG) do SpendSmart, no modelo YP-Agentic. Cobre a aplicação em uso: um
monolito Next.js (App Router) com Supabase Auth e Supabase PostgreSQL com Row Level Security, sem
servidor HTTP próprio.

| Item       | Valor                                                                                   |
| :--------- | :-------------------------------------------------------------------------------------- |
| Disciplina | Testes de Software, BSI, UFRN, 2026.2                                                   |
| Equipe     | José Samuel Silva Lima (Gerente / QA), Marcus Vinícius de Souza Azevedo (Desenvolvedor) |
| Versão     | 2.0 (2026-11-05): inclui o escopo da P3 e corrige o estado da suíte                     |
| Versão 1.0 | Entrega da P2 (Plano Geral de Testes e CI com SonarQube)                                |

Os identificadores RF01 a RF16 e RNF01 a RNF07 vêm do [documento de visão](../produto/visao.md) e são
preservados para que a rastreabilidade entre requisito, User Story e caso de teste continue estável.
As User Stories e os cenários BDD/Gherkin estão em [user-stories.md](../produto/user-stories.md); o
detalhamento por iteração, em [test-plan-iterations.md](../disciplina/iteracoes/test-plan-iterations.md).

### Objetivos

- Definir a estratégia e os níveis de teste (unidade, integração, sistema e aceitação) que cobrem os
  16 requisitos funcionais e os 7 requisitos não funcionais do SpendSmart.
- Automatizar os testes de sistema (ponta a ponta, E2E) a partir dos cenários BDD/Gherkin das User
  Stories, e comparar essa automação com o teste instrumental conduzido por um agente de IA (P3).
- Avaliar a usabilidade (Capacidade de Interação, ISO/IEC 25010:2023, e Heurísticas de Nielsen) e a
  acessibilidade (WCAG 2.2, níveis A e AA) das telas principais, corrigindo pelo menos 2 problemas.
- Manter a matriz de rastreabilidade entre requisito, User Story e caso de teste, e os critérios de
  entrada e saída de cada iteração.
- Registrar riscos e contingências que afetam a confiabilidade da evidência de testes, em especial o
  isolamento entre usuários via RLS.

### Tarefas da disciplina que este plano atende

| Tarefa | Conteúdo                                                                         | Onde está a evidência                                                                                                                |
| :----- | :------------------------------------------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------- |
| P2     | Plano Geral de Testes, Plano de Teste das Iterações, SonarQube e CI              | Este documento, [test-plan-iterations.md](../disciplina/iteracoes/test-plan-iterations.md), [sonarqube.md](../decisoes/sonarqube.md) |
| P3     | Testes de sistema (E2E), teste instrumental com IA, usabilidade e acessibilidade | §2.3, §2.5 e §10 deste documento; relatório em `docs/disciplina/p3/relatorio-testes-sistema-ia.md` (a criar)                         |

---

## 1. Escopo

### 1.1 No escopo

- As 16 User Stories em [user-stories.md](../produto/user-stories.md), com seus critérios de aceitação.
- Os 16 Requisitos Funcionais (RF01 a RF16).
- Os 7 Requisitos Não Funcionais (RNF01 a RNF07) — ver §3.
- A camada de serviço (`src/services/`), que concentra as regras de negócio e a tradução de domínio.
- O trigger de perfil (`on_auth_user_created`) e a RPC `delete_own_account()`, que substituíram as
  rotas privilegiadas `createProfile` e `deleteAccount` (#75). As rotas `health` e `status` de
  `src/app/api/` são públicas e só leem estado.
- As políticas RLS de `profiles`, `categories` e `transactions`.
- As migrations de `supabase/migrations/`.
- **(P3)** Os fluxos ponta a ponta pela interface (`src/app/`), executados num navegador real contra
  a stack local do Supabase.
- **(P3)** Usabilidade e acessibilidade das telas: `/login`, `/register`, `/dashboard`,
  `/transactions`, `/categories` e `/settings`.
- Carga e estresse das checagens de saúde (`/api/health` e `/health`), no build de produção local
  com o k6 — ver §3.2.
- O limite de requisições do `/api/status` (60 por minuto por IP), em teste de unidade e com o k6 —
  ver §3.3.

### 1.2 Fora do escopo

- Validação visual pixel a pixel e design responsivo: os testes tratam comportamento observável e
  critérios verificáveis (WCAG, heurísticas), não aparência.
- Desempenho das telas no navegador, carga contra a Vercel (Preview ou Produção) e testes de
  segurança da informação (varredura, pentest). A carga das checagens de saúde no local está em
  §3.2; contra a Vercel ela gastaria a cota do plano e pareceria um ataque à própria conta. As
  falhas de segurança já conhecidas seguem registradas em issue (#50, #51, #54, #67). Os headers de
  segurança (CSP com nonce, `nosniff`, `frame-ancestors`, `Referrer-Policy`, `Permissions-Policy`)
  são verificados pelo teste de regressão da #24.
- Compatibilidade entre navegadores: o E2E roda no Chromium do Playwright (ver §2.3.1).
- Infraestrutura externa do Supabase que não esteja sob controle da equipe.
- Serviços de terceiros não simulados.
- Execução de testes contra os projetos Supabase de Preview ou de Produção (ver §5).

---

## 2. Níveis de teste

| Nível                            | Pasta / artefato                        | Comando                             | Situação        |
| :------------------------------- | :-------------------------------------- | :---------------------------------- | :-------------- |
| Unidade (services)               | `tests/unit/`                           | `npm test`                          | 260 testes      |
| Mutação                          | `src/services/` (Stryker)               | `npm run test:mutation`             | 97,12%          |
| Unidade de lógica do front-end   | `tests/unit/` (Jest)                    | `npm test`                          | Planejado       |
| Componentes (#33)                | a definir                               | a definir                           | Adiado          |
| Integração do front-end          | `tests/e2e/` (Playwright, rede mockada) | a definir na implementação          | Planejado       |
| Integração (pg-mem)              | `tests/integration/postgres/`           | `npm run test:integration`          | 27 testes       |
| Integração (RLS, Supabase local) | `tests/integration/supabase/`           | `npm run test:integration:supabase` | 42 testes       |
| Regressão                        | `tests/regression/`                     | `npm run test:regression`           | 94 testes       |
| Sistema (E2E automatizado)       | `tests/e2e/` (Playwright)               | `npm run test:e2e`                  | P3              |
| Sistema (instrumental por IA)    | sessão registrada no relatório da P3    | —                                   | P3              |
| Aceitação (manual)               | `docs/acceptance-test-report-*.md`      | —                                   | Iterações 1 a 3 |
| Usabilidade e acessibilidade     | relatório da P3                         | ferramenta de auditoria (§2.5)      | P3              |

### 2.1 Testes de unidade

**Alvo:** métodos de `src/services/` com o cliente Supabase mockado.

**Responsável:** desenvolvedor.

**Foco:** regras de negócio isoladas do banco. São três grupos:

1. **Validação de entrada** — campos obrigatórios, formato de valor numérico, tipo válido.
2. **Mapeamento de erro** — cada código do Postgres deve virar a mensagem correta em português
   (ver os mapas de mensagens de `createCategory` e `updateCategory` em
   `src/services/categoryService.js` como referência).
3. **Mapeamento para DTO** — o service devolve só os campos do mapper (`src/services/utils/mappers.js`),
   nunca a linha crua do banco. O `type` continua `income`/`expense`: os rótulos "Receita" e
   "Despesa" são da interface.

**Mocks:** o cliente Supabase é substituído por um dublê que devolve `{ data, error }`. O foco é
garantir que o service reaja corretamente a cada par possível, inclusive `error` nulo.

O mock precisa de **factory**, e o falso precisa ser montado **dentro** dela. Duas razões, as duas
verificadas:

1. `src/lib/supabase.js:6` chama `createClient` no momento do import, e `createClient(undefined, undefined)`
   lança `supabaseUrl is required`. Sem factory, o Jest precisa inspecionar o módulo real para gerá-lo
   automaticamente, e inspecionar significa executar. O teste morre antes da primeira asserção, com
   `Tests: 0 total`.
2. O `jest.mock` é **hoisted** para o topo do arquivo, acima dos imports e das variáveis. Se a
   factory referenciar uma `const` declarada no arquivo, ela ainda está na zona morta temporal e o
   resultado é `ReferenceError: Cannot access 'X' before initialization`.

```js
// Errado 1: sem factory, o módulo real é executado e lança
jest.mock("@/lib/supabase")

// Errado 2: a factory é hoisted acima desta const
const mockSupabase = { from: jest.fn() }
jest.mock("@/lib/supabase", () => ({ supabase: mockSupabase }))

// Certo: o falso nasce dentro da factory e é importado normalmente
jest.mock("@/lib/supabase", () => ({
  supabase: {
    from: jest.fn(),
    auth: { getSession: jest.fn() }
  }
}))

import { supabase } from "@/lib/supabase"

// e reconfigurado por teste
supabase.auth.getSession.mockResolvedValue({ data: { session: { user: { id: "u1" } } } })
```

O mesmo vale para `global.fetch`, que `authServices` e `profileService` chamam direto.

**Estado atual:** 237 testes em `tests/unit/`, com 100% de cobertura de linhas, ramos e funções em
`src/services/`. A suíte antiga, que cobria só o código morto `categoriaService.js`, foi substituída
(issue [#26](https://github.com/MViniciusCoffe/SpendSmart/issues/26)).

### 2.1.1 Testes de mutação

A cobertura de 100% em `services/` mostra que as linhas são executadas, não que os testes detectam
defeitos. Para medir a eficácia da suíte unitária, o Stryker gera mutantes de `src/services/` e
verifica se algum teste falha com cada um.

| Item            | Valor                                                                                       |
| :-------------- | :------------------------------------------------------------------------------------------ |
| Comando         | `npm run test:mutation`                                                                     |
| Escopo          | `src/services/**/*.js`, executando só o project `unit` do Jest                              |
| Meta            | Mutation score ≥ 85% (`break` do `stryker.conf.json`: abaixo disso o comando e o CI falham) |
| Resultado atual | **97,12%** (540 mortos, 16 sobreviventes aceitos e justificados)                            |

Resultados por rodada, mutantes aceitos e justificativas em [mutation-testing.md](mutacao.md).

### 2.1.2 Testes do front-end

O front-end (`src/app/`, `src/components/`, `src/contexts/`, `src/lib/`) ainda não tem teste
automatizado. Os níveis abaixo seguem a divisão do guia de testes do Next.js 16
(`node_modules/next/dist/docs/01-app/02-guides/testing/`). O que muda de um nível para o outro é
quanto do sistema real é executado.

| Nível                      | O que roda de verdade                            | O que é simulado              | Exemplo no SpendSmart                                                                                                                                      | Ferramenta                           | Prioridade       |
| :------------------------- | :----------------------------------------------- | :---------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------- | :----------------------------------- | :--------------- |
| 1. Unidade (lógica)        | Uma função pura                                  | Nada                          | `parseAmount`, `formatCurrency` e `formatDate` em `src/lib/utils/format.js` (origem do #32); o cálculo de saldo do dashboard, depois de extraído da página | Jest (já instalado)                  | Média            |
| 2. Componente              | Um componente renderizado isoladamente           | Services, roteador, contexto  | `TransactionForm` envia os campos que o service espera (classe de defeito de #10/#21)                                                                      | Jest + jsdom + Testing Library (#33) | Baixa: adiado    |
| 3. Integração do front-end | A aplicação inteira num navegador real           | **Só a rede** para o Supabase | Supabase devolve 500 e a página mostra toast em vez de quebrar; sessão expirada e `withAuth` redireciona para `/login`                                     | Playwright (`page.route()`)          | Alta             |
| 4. Sistema (E2E)           | Tudo: navegador, Next.js, Auth, Postgres com RLS | Nada                          | ST-01 e ST-02 (§2.3.1)                                                                                                                                     | Playwright                           | Obrigatória (P3) |

O nível 3 existe porque o E2E contra o Supabase real só alcança o caminho feliz e os erros que a
interface consegue provocar (e-mail duplicado, senha curta). Falha do banco, queda de rede no meio
de um envio, token expirado e "lista vazia" × "falhou ao carregar" quase não se reproduzem assim.
Interceptando a chamada (`page.route("**/rest/v1/transactions*", ...)`), o teste escolhe a resposta,
com a mesma ferramenta e a mesma pasta do E2E, sem dependência nova.

O nível 2 fica adiado: exige 3 a 4 dependências novas (issue
[#33](https://github.com/MViniciusCoffe/SpendSmart/issues/33)) e um componente que renderiza prova
pouco. O component testing do Playwright (`@playwright/experimental-ct-react`) ainda é experimental
e não resolve sem mocks as peças do Next.js (`next/navigation`, `next/image`).

**Exceção (2026-11-30):** o `AuthContext` tem um teste com React de verdade, em
`tests/regression/authcontext-loading-race.test.js`, no ambiente `jsdom` só daquele arquivo. A corrida
do `loading` só aparece com o provider montado e os efeitos rodando, e o E2E usa o build de produção,
onde ela quase não se reproduz. Entrou só o `jest-environment-jsdom`, sem a Testing Library; o nível 2
continua adiado. Motivos em `docs/decisoes/ferramentas.md` §32.

Consequências da organização:

- O Playwright tem test runner próprio. Os testes ficam em `tests/e2e/`, e essa pasta precisa ser
  ignorada pelo Jest: o padrão do Jest também casa `*.spec.js` e tentaria executar os arquivos do
  Playwright.
- Os níveis 3 e 4 não geram `coverage/lcov.info`. O escopo do Sonar continua `src/services/`; a
  cobertura do front-end é medida por fluxos e cenários Gherkin cobertos, não por linhas.
- A configuração do Playwright recusa `NEXT_PUBLIC_SUPABASE_URL` que não seja local, como a suíte de
  RLS (§2.2).

### 2.2 Testes de integração

**Alvo:** a fronteira entre rota serverless e banco, as constraints do schema e a aplicação do RLS.

**Responsável:** desenvolvedor / testador.

**Casos que só a integração revela:**

| #     | Caso                                                 | Por que só a integração                                                         | Situação                                                                                           |
| :---- | :--------------------------------------------------- | :------------------------------------------------------------------------------ | :------------------------------------------------------------------------------------------------- |
| IT-01 | Isolamento de leitura entre dois usuários            | Depende das políticas RLS, que vivem no banco. Nenhum mock em JS reproduz isso. | `rls.test.js`: conjunto exato de linhas; falha com o RLS desligado (verificado em 2026-11-05)      |
| IT-02 | Isolamento de escrita entre dois usuários            | Depende do `WITH CHECK` das políticas.                                          | `rls.test.js`                                                                                      |
| IT-03 | Deleção de conta remove tudo em cascata              | Depende das chaves estrangeiras para `auth.users`.                              | `account.test.js`: Auth, perfil, categorias e transações somem; a outra conta fica intacta         |
| IT-04 | Exclusão de categoria em uso é rejeitada             | Depende de `ON DELETE RESTRICT`.                                                | pg-mem (`categoryConstraints.test.js`)                                                             |
| IT-05 | Unicidade de categoria por (usuário, nome, tipo)     | Depende da constraint `23505`.                                                  | pg-mem (`categoryConstraints.test.js`)                                                             |
| IT-06 | `amount` não negativo e não zero                     | Depende do `CHECK (amount > 0)`.                                                | pg-mem (CT10.02, CT13.02)                                                                          |
| IT-07 | `transactions.type` deve bater com `categories.type` | FK composta `(category_id, user_id, type)` (#78).                               | pg-mem (`categoryConstraints.test.js`) e Supabase local, com a cascata (`categoryService.test.js`) |
| IT-08 | Cadastro cria Auth e perfil numa operação só         | Depende do trigger em `auth.users` (#75).                                       | `account.test.js`: perfil dos metadados; sem nome ou com data inválida, nenhuma conta fica no Auth |
| IT-09 | `delete_own_account()` só apaga a conta do token     | Depende do `GRANT EXECUTE` e de `auth.uid()` (#75).                             | `account.test.js`: sem sessão → `42501`; a conta de outro usuário não é tocada                     |
| IT-10 | Migrations aplicam do zero sem erro                  | Verifica o guard `to_regclass` e a ordem de execução.                           | Implícito: o pg-mem monta o schema a partir dos `.sql` e o job `rls` do CI roda `supabase start`   |
| IT-11 | Categorias padrão no cadastro e no backfill (#116)   | Depende do trigger em `auth.users` e do SQL da migration.                       | `defaultCategories.test.js`: conta nova com as duas; backfill sem duplicar nem reviver             |

Até a #75, IT-08 e IT-09 eram as rotas `/api/createProfile` e `/api/deleteAccount`, cobertas só com
mock. Desde a remoção das rotas são testes do trigger e da RPC no Supabase local.

**Ambiente:** os dois modos estão em [environments.md §6](../desenvolvimento/ambientes.md#6-testes).

- `tests/integration/postgres/` roda em pg-mem por padrão: o schema vem das próprias migrations,
  sem RLS, políticas, GRANT e triggers. Com `TEST_DATABASE_URL`, roda contra um Supabase local
  descartável; o `tests/integration/db.js` recusa o banco se `auth.users` tiver conta com e-mail,
  porque o `beforeEach` apaga as tabelas inteiras.
- `tests/integration/supabase/` roda contra a stack local do Supabase CLI, com Auth e RLS reais. A
  suíte cria e remove só os próprios 2 usuários, e recusa `NEXT_PUBLIC_SUPABASE_URL` que não seja
  `127.0.0.1`/`localhost`.

### 2.3 Testes de sistema e aceitação

**Alvo:** o comportamento do sistema completo (navegador → Next.js → Supabase Auth/PostgREST →
Postgres com RLS), validado a partir dos cenários BDD/Gherkin das User Stories.

São quatro formas complementares, e a comparação entre as duas primeiras é parte da entrega da P3:

| Forma                                | Quem executa                         | Determinística? | Para que serve                                                 |
| :----------------------------------- | :----------------------------------- | :-------------- | :------------------------------------------------------------- |
| E2E automatizado por script (§2.3.1) | Ferramenta, local e no CI            | Sim             | Regressão dos fluxos críticos a cada mudança                   |
| Teste instrumental por IA (§2.3.2)   | Agente de IA no navegador real       | Não             | Exploração, diagnóstico e descoberta de defeitos não previstos |
| Aceitação dos use cases (§2.3.3)     | Ferramenta, em qualquer ambiente     | Sim             | Conferir as 16 US de uma vez, inclusive em produção            |
| Aceitação manual (§2.3.4)            | QA (colega que não desenvolveu a US) | Não             | Aceite da iteração com o cliente                               |

#### 2.3.1 E2E automatizado por script (P3, Passos 2 e 4)

**Ferramenta: Playwright.** A pesquisa comparativa exigida pela P3 (Selenium WebDriver/IDE, Cypress e
Playwright) e a justificativa completa ficam no relatório `docs/disciplina/p3/relatorio-testes-sistema-ia.md`.
Critérios da comparação, conforme o enunciado: licença e limitações da versão gratuita, arquitetura
de execução (WebDriver HTTP, CDP/WebSockets ou execução no navegador), aderência à stack
(JavaScript, Next.js 16, React 19), gravação, depuração visual e relatórios, e execução headless no
GitHub Actions.

Razões que pesaram para o projeto, além dos critérios gerais:

- Um só runner cobre os níveis 3 e 4 de §2.1.2: E2E contra o Supabase local e estados de erro com a
  rede interceptada (`page.route()`).
- `@axe-core/playwright` leva a auditoria de acessibilidade (§2.5) para dentro dos próprios fluxos.
- O Playwright MCP, usado pelo Claude Code no teste instrumental (§2.3.2), executa o mesmo motor, o
  que torna a comparação script × agente mais direta.
- `webServer` na configuração sobe a aplicação antes da suíte, e o modo headless roda no GitHub
  Actions sem serviço extra.

**Escopo mínimo:** 1 fluxo ponta a ponta por integrante, com caminho feliz e pelo menos uma regra de
erro, rastreado diretamente a cenários Gherkin de [user-stories.md](../produto/user-stories.md). Para respeitar
a regra de dupla verificação (§9), cada integrante automatiza uma US desenvolvida pelo colega:

| ID    | Fluxo                         | Cenários Gherkin rastreados                | Autor do script (proposta) | US desenvolvida por |
| :---- | :---------------------------- | :----------------------------------------- | :------------------------- | :------------------ |
| ST-01 | Criar conta e entrar          | CA-001.01, CA-001.02, CA-001.03, CA-001.04 | Marcus                     | José (US-001)       |
| ST-02 | Registrar e consultar despesa | CA-013.01, CA-013.02, CA-013.03, CA-013.04 | José                       | Marcus (US-013)     |

Fluxos adicionais, se houver tempo, em ordem de valor:

| ID    | Fluxo                                                                                                                      | Por que                                                                         |
| :---- | :------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------ |
| ST-03 | Fluxo principal: criar conta → categorias de receita e despesa → lançamentos → saldo no dashboard (US-016) → excluir conta | Cobre o roteiro de §2.3.4 inteiro e o IT-03 pela interface                      |
| ST-04 | Sair e entrar com outro usuário na mesma aba                                                                               | Regressão da #76 (cache de sessão) e da #67 (logout em outra aba); implementado |
| ST-05 | Excluir categoria com lançamentos (CA-009.02, CA-009.05)                                                                   | Soft delete visível na interface                                                |

**Execução:** `npm run test:e2e` faz `next build` e sobe `next start` na porta 3100, contra o
Supabase CLI local, nunca contra a Vercel ou os bancos remotos (`tests/e2e/support/env.js` recusa
outro host). O build de produção é usado porque, em `next dev`, o Fast Refresh recarregava `/login` em
laço e a auditoria não terminava. Cada execução cria usuários próprios (`e2e-<execução>-...@test.local`)
e os remove ao final, como a suíte de RLS. Evidências no
[relatório da P3](../disciplina/p3/relatorio-testes-sistema-ia.md) §3.3.

**Estado (2026-11-08):** ST-01 implementado (5 testes) e ST-02 implementado (4 testes, um por
critério CA-013.01 a CA-013.04), ambos no CI, no job `rls` do `test.yml`, com o relatório HTML como
artefato. A suíte soma 15 testes. ST-02 é do José; US-013 é do Marcus (dupla verificação, §9).

**Estado (2026-11-15):** ST-04 implementado (`st-04-troca-usuario.spec.js`, 2 testes): troca de
usuário na mesma aba sem recarregar (#76) e logout em outra aba (#67). Os dois falhavam antes da
correção. A suíte soma 17 testes. Correção de defeito fora do escopo da disciplina, sem dupla
verificação.

**Estado (2026-11-17):** exclusão de conta pela tela (`us-004-excluir-conta.spec.js`, 1 teste,
CA-004.01 e CA-004.02), escrito na #75 porque a página de configurações passou a excluir pela RPC. A
suíte soma 18 testes.

**Estado (2026-11-19):** `/health` contra o Supabase local (`health.spec.js`, 1 teste), da T4/P5
(tacianosilva/bsi-tasks#604). Os testes de regressão da rota mockam o `fetch`; este é o único que
exercita a RPC `health_check()` e o `/auth/v1/health` reais antes do smoke test em produção. A suíte
soma 19 testes.

**Estado (2026-11-30):** perfil pela tela de configurações (`us-003-perfil.spec.js`, 1 teste,
CA-003.01 e CA-003.02), regressão do BUG-06 reconfirmado no teste de aceitação de 2026-11-29: a tela
abre com os dados atuais, "Salvar" só liga quando algo muda, e o telefone apagado grava `null`. A
suíte soma 20 testes.

**CI (recomendado pela P3):** um job headless no `test.yml` que reaproveita a subida do Supabase do
job `rls`, faz `next build` e `next start` e roda a suíte E2E.

#### 2.3.2 Teste instrumental por agente de IA (P3, Passos 3 e 5)

Diferença central: no E2E por script, a IA pode ajudar a **escrever** o código de teste, que depois
roda sem ela. No teste instrumental, o agente **opera a aplicação em execução**: controla o
navegador, lê a árvore DOM e a de acessibilidade, preenche campos, lê console e rede, e valida o
estado em tempo real.

| Item       | Definição                                                                                                                                     |
| :--------- | :-------------------------------------------------------------------------------------------------------------------------------------------- |
| Agentes    | Claude Code com um servidor MCP de navegador (Playwright MCP ou Chrome DevTools MCP) e/ou Google Antigravity (Browser Subagent)               |
| Entrada    | Um cenário de aceitação Gherkin do projeto, entregue ao agente com o papel de QA Instrumental                                                 |
| Ambiente   | Aplicação local (`npm run dev`) com dados sintéticos; nunca Preview ou Produção                                                               |
| Registro   | Agente e ambiente, prompt, passos executados, evidências (capturas, console, rede) e diagnóstico                                              |
| Comparação | Script (§2.3.1) × instrumental: determinismo, reprodutibilidade, custo de manutenção, tempo de execução e descoberta exploratória de defeitos |

Sugestão de cenário: o mesmo de um fluxo automatizado (por exemplo, CA-013.02), para que a
comparação seja sobre a mesma especificação.

#### 2.3.3 Aceitação automatizada dos use cases (`npm run demo`)

Uma spec Playwright por user story em `tests/acceptance/us-NNN.spec.js` (US-001 a US-016, 50 testes).
Cada teste começa pelo ID do critério de [user-stories.md](../produto/user-stories.md), então o relatório HTML é a
lista de critérios aprovados. O catálogo `tests/acceptance/use-cases.js` descreve o que cada US testa e
quais critérios ficam fora do navegador, com o teste automatizado que os cobre (`npm run demo -- --lista`).

Diferenças em relação ao E2E da §2.3.1:

- **Roda em qualquer ambiente**: local (build + Supabase local), Preview (`--url`) e produção. Nada usa
  a chave secreta (#75): cada spec cadastra uma conta `demo-<execução>-usNNN@example.com` pela tela e
  a exclui pela tela no fim (US-004). O que não puder ser excluído é listado no fim da execução. Em
  produção o script pede confirmação antes de criar as contas.
- **Uma conta por spec**, com a sessão salva entre os testes do arquivo, que rodam em série: o
  Supabase hospedado aceita 30 cadastros e logins a cada 5 minutos por IP, e a suíte inteira usa ~25.
- **Não substitui o E2E**: ele confere o banco por fora e roda no CI; a demonstração só olha a tela.
  A exceção é a US-004 no local, que confere a cascata no banco.

| Comando                                              | O que faz                                          |
| :--------------------------------------------------- | :------------------------------------------------- |
| `npm run demo -- --lista`                            | Mostra cada US, o que testa e o que fica de fora   |
| `npm run demo`                                       | Todas as US no local                               |
| `npm run demo -- --alvo producao`                    | Todas as US em produção (pede confirmação)         |
| `npm run demo -- --alvo preview --url https://…`     | Todas as US num deploy de Preview                  |
| `npm run demo -- --us 1,6,13 --visivel [--lento ms]` | Só algumas US, com o navegador aberto e mais lento |
| `npm run demo:relatorio`                             | Abre o relatório HTML da última execução           |

Primeira execução local em 2026-12-01: 49/49 em 2,3 min, sem contas `demo-` restantes no banco.

#### 2.3.4 Aceitação manual

**Fluxo principal:** criar conta -> entrar -> ver dashboard vazio -> criar categoria de receita ->
criar categoria de despesa -> registrar receita -> registrar despesa -> conferir saldo ->
alterar perfil -> sair -> entrar de novo -> excluir conta e confirmar que tudo sumiu.

Os relatórios de aceitação por iteração estão em `docs/acceptance-test-report-*.md`, sempre escritos
pelo colega que não desenvolveu a história.

**Critério de saída da iteração** (adaptado do modelo BSI):

- [ ] 100% dos casos de aceitação planejados foram executados
- [ ] Nenhum defeito de prioridade alta ou crítica permanece aberto
- [ ] Os testes de unidade e integração das funcionalidades estão concluídos
- [ ] As User Stories atendem aos próprios critérios de aceitação

### 2.4 Testes de regressão

Todo defeito corrigido ganha um teste em `tests/regression/`, nomeado pela issue (ex.:
`issue10-21-transactionService.test.js`); defeito sem issue leva o nome do assunto. Hoje são 94
testes, cobrindo #10/#21, #11, #24, #32, #76, falha de rede nos services, o `/api/status`, a prontidão
do `/health`, fuso horário em `formatDate`, nome de categoria deletada e, desde 2026-11-30, a corrida
do `loading` no `AuthContext` e o valor no formulário de edição de transação (`250,00`, não `250`). Eles rodam só localmente
(`npm run test:regression` ou `npm run test:all`) e no job `test` do `test.yml` desde 2026-11-06;
antes rodavam só localmente.

**Exceção (2026-11-17, #78):** quando só o banco real mostra o defeito, a regressão fica em
`tests/integration/supabase/`, com a issue no nome do teste, e roda no job `rls` do CI. Um mock em
`tests/regression/` repetiria o teste unitário sem ver o defeito. Caso atual: a propagação do tipo
da categoria às transações (CA-008.03), que vem do `ON UPDATE CASCADE` da FK composta, em
`categoryService.test.js` ("regressão da CA-008.03, #78").

Os fluxos E2E de §2.3.1 também cumprem papel de regressão para os defeitos de interface já corrigidos
(#10, #21, #22, #23, #43).

### 2.5 Usabilidade e acessibilidade (P3, Passo 6)

**Acessibilidade (WCAG 2.2, níveis A e AA).** Auditoria automática com ferramenta livre (Lighthouse,
axe-core / `@axe-core/playwright`, WAVE ou Pa11y), complementada por inspeção do agente de IA e por
verificação manual do que a ferramenta não mede: navegação só por teclado, foco visível, ordem de
foco e leitura por leitor de tela.

**Usabilidade.** Avaliação heurística pelas 10 Heurísticas de Nielsen e pelas subcaracterísticas da
Capacidade de Interação da ISO/IEC 25010:2023 (reconhecimento de adequação, aprendizagem,
operabilidade, proteção contra erro do usuário, engajamento, inclusividade, assistência ao usuário e
autodescrição), combinando a inspeção do agente de IA com a revisão crítica da equipe.

| Item              | Definição                                                                                                 |
| :---------------- | :-------------------------------------------------------------------------------------------------------- |
| Telas             | `/login`, `/register`, `/dashboard`, `/transactions`, `/categories`, `/settings`                          |
| Linha de base     | Pontuação e lista de violações de cada tela, antes de qualquer correção                                   |
| Correção          | Pelo menos 2 problemas reais corrigidos no código, priorizando violações de nível A e AA de maior impacto |
| Evidência         | Antes × Depois (código, tela e pontuação) no relatório, com link do PR das melhorias                      |
| Achados restantes | Viram issues no repositório do projeto, com o critério WCAG ou a heurística correspondente                |

Com `@axe-core/playwright`, a verificação de acessibilidade entra nos próprios fluxos de §2.3.1, para
que uma regressão de acessibilidade falhe o CI. Além das regras WCAG A/AA, `a11y-audit.spec.js` roda
a boa prática `heading-order` (título sem salto de nível, #82); as demais regras `best-practice` do
axe não foram avaliadas pela equipe e ficam fora.

---

## 3. Estratégia por requisito não funcional

Os RNF definem as qualidades que a aplicação precisa manter. A coluna "Como verificar" aponta o
teste ou a inspeção que cobre cada um.

| ID    | Requisito não funcional                                                                                                                             | Como verificar                                         |
| :---- | :-------------------------------------------------------------------------------------------------------------------------------------------------- | :----------------------------------------------------- |
| RNF01 | Roda sobre Node.js, sem servidor HTTP próprio. As únicas rotas server-side são as funções serverless em `src/app/api/`.                             | Inspecionar `package.json` e `src/app/api/`            |
| RNF02 | Toda comunicação é JSON: o cliente fala com o Supabase via PostgREST, e as rotas serverless recebem e devolvem JSON.                                | `api-admin-client-and-status.test.js`                  |
| RNF03 | Persistência em PostgreSQL, com constraints e índices aplicados por migration.                                                                      | IT-10, IT-04, IT-05, IT-06                             |
| RNF04 | Sessão gerenciada pelo Supabase Auth e nenhum dado de um usuário visível a outro.                                                                   | IT-01, IT-02, IT-08, IT-09, CA-002.02, ST-04           |
| RNF05 | O acesso do navegador ao Supabase depende da configuração de CORS feita no painel do projeto, não no código.                                        | Configuração do projeto Supabase                       |
| RNF06 | Servidor na porta 3000 em desenvolvimento; a Vercel não expõe porta.                                                                                | Ver [environments.md](../desenvolvimento/ambientes.md) |
| RNF07 | Separação entre interface, regra de negócio, cliente e operações privilegiadas: `src/app/`, `src/services/`, `src/lib/supabase.js`, `src/app/api/`. | Inspeção estática + revisão                            |

**RNF04 é o requisito de segurança central.** Ele se verifica por observação do resultado, e não
pela presença de um mecanismo: o que importa é que uma consulta com o usuário A não devolva linha
do usuário B. Os testes IT-01 e IT-02 são a verificação disso, e por isso são os únicos dois casos
que exigem ambiente com RLS ativo.

### 3.1 Características de qualidade avaliadas na P3

Usabilidade e acessibilidade não têm RNF próprio no [documento de visão](../produto/visao.md). A P3 as avalia
como características de qualidade, com os critérios de §2.5. Se a equipe decidir que viram requisito
(por exemplo, "WCAG 2.2 AA nas telas principais"), o RNF novo nasce no documento de visão e só então
ganha linha na tabela acima.

| Característica                        | Referência                  | Abordagem                                                    | Critério                                                   |
| :------------------------------------ | :-------------------------- | :----------------------------------------------------------- | :--------------------------------------------------------- |
| Acessibilidade                        | WCAG 2.2, A e AA            | Ferramenta de auditoria + teclado + IA                       | Linha de base registrada; ≥ 2 correções com Antes × Depois |
| Capacidade de Interação (usabilidade) | ISO/IEC 25010:2023, Nielsen | Avaliação heurística assistida por IA e revisada pela equipe | Problemas classificados por heurística e severidade        |

### 3.2 Teste de carga (k6)

**Pergunta que o teste responde:** quantas requisições por segundo as checagens de saúde aguentam
antes de degradar, e se o desempenho piorou entre uma versão e outra (os thresholds reprovam a
execução). O `/health` é o alvo do smoke test do deploy, então é a rota que precisa responder rápido
sob pressão.

**Ferramenta:** [k6](https://grafana.com/docs/k6/latest/) 2.4.0, pela imagem oficial
`grafana/k6:2.4.0` no Docker (sem dependência npm, versão fixa). O script fica em
`tests/load/health.js` e o `scripts/load.js` cuida do resto: confere o Supabase local, faz o build,
sobe o `next start` na porta 3100, roda o k6 e derruba o servidor.

```bash
npm run test:load                         # smoke: 2 req/s por rota durante 30 s
npm run test:load -- --perfil carga       # sobe até 20 req/s por rota, mantém 2 min, desce
npm run test:load -- --perfil estresse    # rampa até 300 req/s por rota: passa do limite medido
npm run test:load -- --painel             # painel ao vivo do k6 em localhost:5665
npm run test:load -- --sem-build          # reaproveita o build anterior (.next)
TAXA=150 npm run test:load -- --perfil carga   # troca a taxa do patamar, para explorar
LIMITE_P95=1 npm run test:load            # limite impossível: mostra o gate reprovando (código 99)
```

O relatório HTML de cada perfil fica em `test-results/load/<perfil>.html`.

**Como o teste é montado:**

- **Duas rotas**, para separar onde está o custo: `/api/health` (vida, sem I/O, mede só o Next.js) e
  `/health` (prontidão, consulta o banco e o Auth a cada chamada).
- **Taxa de chegada (modelo aberto):** os executores `constant-arrival-rate` e
  `ramping-arrival-rate` mantêm as requisições por segundo mesmo quando o app fica lento. No modelo
  fechado (`constant-vus`), cada usuário virtual espera a resposta anterior, a taxa cai justamente
  quando o app sofre (_coordinated omission_) e o teste esconde a lentidão.
- **Perfis na ordem da documentação do k6:** smoke primeiro (o script funciona e qual é a linha de
  base), depois carga (uso esperado) e estresse (acima do esperado). Spike, soak e breakpoint ficam de
  fora: o estresse em rampa já mostra o ponto de quebra.
- **Thresholds** (código de saída 99 quando estouram):

| Métrica                                 | Limite                    | Por quê                                                         |
| :-------------------------------------- | :------------------------ | :-------------------------------------------------------------- |
| `http_req_failed`                       | `rate<0.01`               | Menos de 1% de status de erro ou falha de rede                  |
| `checks`                                | `rate>0.99`               | Status 200 e corpo certo (`status: "ok"`, banco e Auth `"ok"`)  |
| `http_req_duration{scenario:vida}`      | `p(95)<100`               | Sem I/O, só o Next.js                                           |
| `http_req_duration{scenario:prontidao}` | `p(95)<300`, `p(99)<1000` | Uma ida ao banco e outra ao Auth; `LIMITE_P95` troca o p95      |
| `dropped_iterations`                    | `count==0`                | Se o k6 não iniciou uma requisição no horário, a taxa não valeu |

Os limites foram fixados depois do smoke, com folga sobre a linha de base, e não chutados antes.

**Resultados (08/12/2026, AMD Ryzen 7 4800H, 16 threads, 14 GB, Supabase CLI 2.121 local):**

| Perfil e taxa por rota                 | Requisições | Falhas | p95 vida | p95 prontidão | p99 prontidão | Resultado           |
| :------------------------------------- | ----------: | -----: | -------: | ------------: | ------------: | :------------------ |
| smoke, 2 req/s                         |         121 |     0% |  9,33 ms |      20,03 ms |      75,22 ms | Passou              |
| carga, até 20 req/s                    |       5.698 |     0% |  4,81 ms |      10,82 ms |      13,31 ms | Passou              |
| exploração, 100 req/s                  |      31.498 |     0% |  4,05 ms |       8,93 ms |      11,23 ms | Passou              |
| exploração, 200 req/s                  |      62.998 |     0% |  5,68 ms |      15,00 ms |      58,61 ms | Passou              |
| exploração, 300 req/s                  |      77.115 | 11,43% |   1,31 s |        4,65 s |       59,99 s | Reprovou            |
| exploração, 600 req/s                  |     126.579 | 23,04% |   1,42 s |        7,78 s |       59,99 s | Reprovou            |
| estresse, rampa até 300 req/s em 2 min |      54.667 |  8,11% |   892 ms |        2,70 s |       45,24 s | Reprovou (esperado) |

**Leitura:** até 200 req/s por rota (400 req/s no total, somando as duas) as duas rotas respondem
em milissegundos, sem falha. Entre 200 e 300 req/s a prontidão colapsa: a mediana continua baixa,
mas a cauda vai a dezenas de segundos e 11% de todas as requisições falham (503 ou o timeout de 60 s
do k6). A 600 req/s a diferença entre as rotas fica clara: a prontidão responde 200 em só 23% das
chamadas, enquanto a vida, que não faz I/O, ainda responde em 96%. O gargalo é a ida ao Supabase
local a cada `/health`, não o Next.js.

**Limites da medição:**

- Os números são desta máquina, com o Supabase local no mesmo computador do app e do k6. Não valem
  para produção, onde o app roda como função serverless da Vercel (região `gru1`, com _cold start_ e
  várias instâncias) e o banco está em outro serviço (`sa-east-1`).
- O teste não roda contra a Vercel nem no CI: o runner do GitHub tem desempenho variável e os
  limites precisariam de outra calibração.

### 3.3 Limite de requisições do `/api/status`

**Pergunta que o teste responde:** um IP só consegue fazer o app martelar o Supabase pelo
`/api/status`? A rota é pública e cada chamada dispara quatro checagens (banco, Auth, `/api/health`
e a vercel.com). O cache do CDN não segura quem varia a query string. Regra e motivos:
[code-conventions.md](../arquitetura/convencoes-de-codigo.md#rotas-de-api-srcappapi-e-health).

**Comportamento esperado:** até 60 requisições por minuto do mesmo IP, `200`; a partir da 61ª,
`429` com `Retry-After` (segundos até liberar) e `Cache-Control: no-store`, sem executar nenhuma
checagem. Outro IP continua sendo atendido.

**Como é verificado:**

| Nível   | Onde                                                    | O que confere                                                                                                                         |
| :------ | :------------------------------------------------------ | :------------------------------------------------------------------------------------------------------------------------------------ |
| Unidade | `tests/unit/lib/rateLimit.test.js` (relógio controlado) | Limite, `Retry-After`, janela deslizante (sem o dobro na virada do minuto), recusada não ocupa lugar, memória limitada, leitura do IP |
| Unidade | o mesmo arquivo, chamando o `GET` da rota               | 61ª chamada com `429`, `Retry-After` e `no-store`; nenhuma checagem executada; outro IP atendido                                      |
| Carga   | `tests/load/status-rate-limit.js` (k6)                  | No build local, ao vivo: a curva de `200` para e a de `429` começa                                                                    |

```bash
npm run test:load -- --perfil limite            # 1 min, 2 req/s de um IP fixo e 2 req/s de IPs variados
npm run test:load -- --perfil limite --painel   # o mesmo, com o painel ao vivo
```

O cenário `um_ip` manda tudo com o mesmo `x-forwarded-for`; o `muitos_ips`, um IP diferente por
requisição. Thresholds: no máximo 60 aceitas do IP fixo, pelo menos 50 barradas, todas as checagens
passando (inclusive `Retry-After` e `no-store` em cada `429`) e nenhuma falha de verdade (`429` conta
como resposta esperada; erro é `5xx` ou falha de rede).

**Resultado (08/12/2026, build local):** IP fixo com 60 aceitas e 61 barradas; os 121 pedidos de
IPs variados com `200`; 100% das 363 checagens; código de saída 0.

**Limites:**

- O contador fica na memória de cada instância. Na Vercel, com várias instâncias, cada uma conta
  separado, e o contador zera quando a instância reinicia. A proteção global seria um armazenamento
  compartilhado ou o firewall da Vercel.
- No local, o `next start` aceita o `x-forwarded-for` como o cliente mandou: é isso que deixa o k6
  simular IPs. Na Vercel o header é sobrescrito com o IP real e não dá para falsificar.
- O perfil `limite` precisa de um servidor recém-iniciado (o `npm run test:load` sobe um novo a cada
  execução): o contador de uma execução anterior deixaria o IP fixo já barrado.

---

## 4. Matriz de casos de teste

Cobertura de US por nível. "Un." = unidade, "Int." = integração, "E2E" = sistema automatizado
(§2.3.1), "Aceit." = aceitação manual. O detalhamento por critério de aceitação está em
[user-stories.md](../produto/user-stories.md).

| US                       | Un. | Int.           | E2E   | Aceit. | Observação                                                                                                            |
| :----------------------- | :-- | :------------- | :---- | :----- | :-------------------------------------------------------------------------------------------------------------------- |
| US-001 Criar conta       | x   | IT-08          | ST-01 | x      | Perfil por trigger, sem rollback (#75; #25 coberto no IT-08)                                                          |
| US-002 Entrar            | x   |                | ST-01 | x      | Mapeamento de erro é 100% cliente                                                                                     |
| US-003 Perfil            | x   |                | x     | x      | CA-003.01/02 em `us-003-perfil.spec.js`; CA-003.04 em discussão (aviso vem do Auth, #11)                              |
| US-004 Excluir conta     | x   | IT-03, IT-09   | x     |        | RPC `delete_own_account()` (#75); E2E em `us-004-excluir-conta.spec.js`                                               |
| US-005 Privacidade       |     | IT-01, IT-02   | ST-04 |        | IT-01/IT-02 comparam o conjunto exato (#66)                                                                           |
| US-006 Criar categoria   | x   | IT-05          | ST-03 |        |                                                                                                                       |
| US-007 Listar categorias | x   | IT-01, service | ST-03 | ?      | `categoryService` real no Supabase local, com estado vazio (CA-007.02); sem relatório de aceitação próprio em `docs/` |
| US-008 Alterar categoria | x   | IT-07          |       |        | CA-008.03: diálogo na tela, propagação do tipo pelo banco (`ON UPDATE CASCADE`, #78)                                  |
| US-009 Excluir categoria | x   | IT-04          | ST-05 |        | Soft delete; CA-009.03 com contagem real                                                                              |
| US-010 Registrar receita | x   | IT-06          | ST-03 | x      | #10 e #21 resolvidos (PR #42)                                                                                         |
| US-011 Listar receitas   | x   | IT-01          | ST-03 |        |                                                                                                                       |
| US-012 Excluir receita   | x   |                |       |        |                                                                                                                       |
| US-013 Registrar despesa | x   | IT-06          | ST-02 | x      | #21 resolvido (PR #42)                                                                                                |
| US-014 Listar despesas   | x   | IT-01          | ST-02 |        |                                                                                                                       |
| US-015 Excluir despesa   | x   |                |       |        |                                                                                                                       |
| US-016 Dashboard         |     | IT-07          | ST-03 | x      | Agregação no cliente; o tipo de cada lançamento é garantido pela FK composta (IT-07)                                  |

**Total: 16 User Stories, 10 casos de integração (IT), 2 fluxos E2E obrigatórios e 3 opcionais (ST).**

**Cobertura atual: 443 testes automatizados** (260 unidade, 27 pg-mem, 42 Supabase local, 94
regressão e 20 E2E: 5 do ST-01, 4 do ST-02, 2 do ST-04, 1 da US-003, 1 da US-004, 6 da auditoria de
acessibilidade e 1 do `/health`), conferidos em 2026-12-08.

Lacunas conhecidas, em ordem de prioridade: US-012/US-015 sem integração nem E2E; US-003 sem
integração.

---

## 5. Ambiente de testes

Os ambientes (local, Preview e Produção) estão em [environments.md](../desenvolvimento/ambientes.md). Os testes
usam **somente** a máquina local.

| Item              | Definição                                                                                                        |
| :---------------- | :--------------------------------------------------------------------------------------------------------------- |
| Banco             | Supabase CLI local (Postgres 17, `supabase/config.toml`) e pg-mem                                                |
| Autenticação      | Supabase Auth local, com confirmação de e-mail desligada (`enable_confirmations = false`)                        |
| Sessão            | Tokens do Supabase, persistidos no navegador                                                                     |
| Isolamento        | RLS por `auth.uid()`                                                                                             |
| Aplicação (E2E)   | `npm run dev` em `http://localhost:3000`                                                                         |
| Dados             | Sintéticos, criados e removidos pela própria suíte (`tests/helpers/factory.js` e cadastro pela interface no E2E) |
| Serviços externos | Nenhum; no nível de unidade, `supabase` e `fetch` são mockados                                                   |
| Proibido          | Rodar qualquer suíte contra os projetos Supabase de Preview ou de Produção                                       |

A separação por nível:

| Nível                        | Sobe com                         | Cobre                                                   | Não cobre                                             |
| :--------------------------- | :------------------------------- | :------------------------------------------------------ | :---------------------------------------------------- |
| `tests/integration/postgres` | pg-mem (padrão, inclusive no CI) | Constraints, chaves estrangeiras, unicidade, migrations | RLS, GRANT e triggers, descartados ao montar o schema |
| `tests/integration/supabase` | Stack local completa             | RLS, isolamento entre usuários                          | Interface                                             |
| E2E (P3)                     | Stack local + `npm run dev`      | Fluxo completo pela interface                           | Navegadores fora do escolhido; desempenho             |

---

## 6. Riscos e contingências

| Risco                                              | Impacto no teste                                                                                                              | Mitigação                                                                                                            |
| :------------------------------------------------- | :---------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------- |
| **RLS só é criado se `auth.users` existir**        | Alto. Em Postgres puro o RLS nunca é aplicado, e o teste pode passar vazando dados sem acusar erro.                           | RLS só se testa na stack local do Supabase. Nunca só com Postgres puro. Ver IT-01 e IT-02.                           |
| **Teste destrutivo apontado para banco com dados** | Alto. Em 2026-11-04 o `beforeEach` da integração apagou o Supabase local por causa de um `TEST_DATABASE_URL` no `.env.local`. | `db.js` recusa banco com contas com e-mail; a suíte RLS recusa URL não local; o E2E segue a mesma regra.             |
| **Fluxo E2E instável (flaky)**                     | Médio. Esperas por tempo fixo e dados compartilhados entre execuções geram falso negativo.                                    | Usuário próprio por execução, seletores por papel/rótulo acessível e espera por estado, nunca por tempo.             |
| **Teste instrumental por IA não é reprodutível**   | Médio. Duas sessões com o mesmo prompt podem seguir caminhos diferentes.                                                      | Registrar prompt, passos e evidências; usar o instrumental para exploração e diagnóstico, e o script para regressão. |
| **Defeitos de sessão no front-end**                | Médio. Cache de sessão nunca limpo (#76) e `AuthContext` sem `onAuthStateChange` (#67): corrigidos em 2026-11-15.             | ST-04 cobre os dois no navegador; a regressão da #76 cobre o service.                                                |
| **Invariante `type` não verificada**               | Resolvido (#78). Despesa em categoria de receita, ou transação na categoria de outro usuário, corrompia o dashboard.          | FK composta `(category_id, user_id, type)`; IT-07 no pg-mem e no Supabase local.                                     |
| **Funções `SECURITY DEFINER` (IT-08, IT-09)**      | Médio. Trigger e RPC rodam com o dono e ignoram o RLS; um erro nelas alcança outras contas.                                   | `search_path = ''`, `EXECUTE` explícito e `account.test.js` com duas contas (#75).                                   |
| **Front-end fora da cobertura medida (#33)**       | Baixo para a P3. A cobertura de 100% vale só para `src/services/`.                                                            | E2E cobre o comportamento da interface; testes de componente depois da P3.                                           |

Riscos já mitigados: asserções vacuamente verdadeiras no RLS (#66, as leituras comparam o conjunto
exato e a suíte falha com o RLS desligado); suíte sobre código morto (#26), ausência de ambiente de teste
dedicado (#20), contrato de DTO inconsistente (#10, #21), `updated_at` sem trigger e estado vazio
inexistente (#13).

---

## 7. Critérios de entrada e saída

### Entrada

- [x] Código da branch `main` disponível
- [x] Ambiente de teste Supabase funcional e isolado (Supabase CLI local, #20)
- [x] Schema aplicado via migrations
- [x] Dados de teste criados e removidos pela própria suíte
- [x] Testes de unidade das funcionalidades executados e aprovados
- [x] (P3) Ferramenta E2E escolhida: Playwright
- [ ] (P3) Playwright instalado e configurado, com comando documentado

### Saída

- [ ] Todos os casos de aceitação executados
- [ ] Nenhum defeito de prioridade alta ou crítica aberto
- [ ] Testes de unidade e integração concluídos
- [x] Relatório de cobertura gerado em formato `lcov` — `coverage/lcov.info`, 100% em `services/`
- [ ] As User Stories atendem aos próprios critérios de aceitação
- [x] (P3) ST-01 e ST-02 passando localmente, com evidência no relatório
- [x] (P3) Sessão de teste instrumental registrada, com análise comparativa
- [x] (P3) Linha de base de acessibilidade e usabilidade registrada e ≥ 2 melhorias aplicadas

---

## 8. Ferramentas

| Categoria                   | Ferramenta                                               | Uso                                                                                                   |
| :-------------------------- | :------------------------------------------------------- | :---------------------------------------------------------------------------------------------------- |
| Testes unitários            | Jest 30                                                  | Testes de `services/` com o cliente Supabase mockado                                                  |
| Transformação               | `babel-jest` com `jest.babel.config.js`                  | Converte ESM e JSX; os aliases `@/...` vêm do `moduleNameMapper` do `jest.config.js`                  |
| Testes de mutação           | Stryker 10 (`npm run test:mutation`)                     | Score 97,12% em `services/` — ver [mutation-testing.md](mutacao.md)                                   |
| Cobertura                   | Jest `--coverage`, formato `lcov`                        | Relatório consumido pelo SonarQube — ver [sonarqube.md](../decisoes/sonarqube.md)                     |
| Testes de integração        | Jest + pg-mem e Supabase CLI local                       | IT-01 a IT-10                                                                                         |
| Testes de sistema (E2E)     | Playwright                                               | ST-01 a ST-05 e integração do front-end com rede interceptada (§2.1.2)                                |
| Teste de carga              | k6 2.4.0 (Docker `grafana/k6:2.4.0`)                     | `npm run test:load`: carga das checagens (§3.2) e limite do `/api/status` (§3.3)                      |
| Teste instrumental por IA   | Claude Code + MCP de navegador e/ou Google Antigravity   | Sessão exploratória a partir de um cenário Gherkin                                                    |
| Auditoria de acessibilidade | Lighthouse, axe-core, WAVE ou Pa11y                      | Linha de base e Antes × Depois (WCAG 2.2 A/AA)                                                        |
| Gestão de casos             | GitHub Issues                                            | Rastreabilidade US / CT / RF                                                                          |
| Lint                        | ESLint 9, flat config                                    | `eslint.config.js`. Erro e aviso                                                                      |
| Formatação                  | Prettier 3                                               | Arquivos de staged, via `lint-staged` no `pre-commit`                                                 |
| Padrão de commit            | Commitlint + Husky                                       | Conventional Commits                                                                                  |
| Análise estática            | SonarQube Community Build (LABENS), projeto `spendsmart` | Análise, cobertura LCOV e code smells — ver [sonarqube.md](../decisoes/sonarqube.md)                  |
| Execução contínua           | GitHub Actions                                           | `test.yml` (unidade + pg-mem; job `rls` com Supabase local), `lint.yml`, `sonar.yml` e `mutation.yml` |
| Banco                       | PostgreSQL 17 (Supabase CLI) e pg-mem                    | Persistência e verificação de constraints                                                             |

**Por que o ESLint está na série 9 e não na 10.** O `typescript-eslint@8.70.1` que vem no
`eslint-config-next` não implementa `scopeManager.addGlobals`, exigido pelo ESLint 10. Como o
`peerDependencies` declara suporte a 10, não há aviso de conflito na instalação e o erro só
aparece ao lintar um arquivo nomeado. Demais detalhes em [tooling-decisions.md](../decisoes/ferramentas.md).

---

## 9. Papéis e responsabilidades

| Membro                           | Papel no projeto | Responsabilidade nos testes                                                                                    |
| :------------------------------- | :--------------- | :------------------------------------------------------------------------------------------------------------- |
| José Samuel Silva Lima           | Gerente / QA     | Aceitação das iterações, execução e relatório dos casos de aceitação da US do colega, decisão de entrada/saída |
| Marcus Vinícius de Souza Azevedo | Desenvolvedor    | Testes de unidade e integração da própria implementação, cobertura, correção dos achados do SonarQube          |

Distribuição por nível:

| Nível                        | Responsável                                       | Quem revisa                                 |
| :--------------------------- | :------------------------------------------------ | :------------------------------------------ |
| Unidade                      | Desenvolvedor                                     | QA executa `npm test` e confere a cobertura |
| Integração                   | Desenvolvedor                                     | QA confere o resultado no PR                |
| Sistema (E2E)                | Cada integrante, 1 fluxo da US do colega (§2.3.1) | O colega, no PR                             |
| Teste instrumental por IA    | Equipe (divisão no relatório da P3)               | Equipe, na análise comparativa              |
| Usabilidade e acessibilidade | Equipe (divisão no relatório da P3)               | Equipe                                      |
| Aceitação                    | QA (José Samuel)                                  | Product Owner / cliente                     |

Regra de dupla verificação: **ninguém aprova a própria US.** O relatório de Testes de Aceitação de
cada iteração é sempre escrito pelo colega que não desenvolveu a história, conforme
[iteration-plan.md](../disciplina/iteracoes/iteration-plan.md) §3. Na P3, a mesma regra orienta a autoria dos fluxos E2E.

---

## 10. Entregáveis da P3

| Entregável                                                                                                     | Onde                                                                   | Situação                                               |
| :------------------------------------------------------------------------------------------------------------- | :--------------------------------------------------------------------- | :----------------------------------------------------- |
| Issue "P3 - Testes de Sistema, Testes Instrumentais com IA, Usabilidade e Acessibilidade - Grupo <Nome>"       | `bsi-tasks` e repositório do projeto                                   | Feito (#83 e `bsi-tasks` #577)                         |
| Branches da entrega (ex.: `docs/#<id>-testes-sistema-ia`, `test/#<id>-e2e-suite`)                              | Repositório do projeto                                                 | Feito (`test/#83-e2e-suite`, `test/#83-st-02-despesa`) |
| Pesquisa comparativa de ferramentas E2E e decisão técnica                                                      | `docs/disciplina/p3/relatorio-testes-sistema-ia.md`                    | Feito                                                  |
| Pesquisa sobre IA em testes de sistema e teste instrumental                                                    | `docs/disciplina/p3/relatorio-testes-sistema-ia.md`                    | Feito                                                  |
| Scripts E2E (ST-01, ST-02) e comando de execução documentado                                                   | `tests/e2e/` e [execution-manual.md](../desenvolvimento/como-rodar.md) | Feito (ST-01 e ST-02)                                  |
| Evidências da execução E2E (e job headless no CI, recomendado)                                                 | Relatório e `.github/workflows/test.yml`                               | Feito (CI no job `rls`)                                |
| Sessão de teste instrumental por IA e análise comparativa                                                      | `docs/disciplina/p3/relatorio-testes-sistema-ia.md`                    | Feito                                                  |
| Auditoria de acessibilidade e de usabilidade (linha de base)                                                   | `docs/disciplina/p3/relatorio-testes-sistema-ia.md`                    | Feito                                                  |
| ≥ 2 melhorias de usabilidade/acessibilidade (Antes × Depois)                                                   | PR para `main`, referenciado no relatório                              | Feito (2)                                              |
| Links atualizados em `softwaretesting/20262/README.md`                                                         | `bsi-tasks`                                                            | Feito (`bsi-tasks` PR #578)                            |
| Texto no SIGAA: grupo, integrantes e usuários do GitHub, issue, PRs, relatório, scripts E2E e PR das melhorias | SIGAA                                                                  | Após o merge do ST-02                                  |

Commits convencionais referenciam a issue da P3 (`#<id>`), e as entregas chegam à `main` por Pull
Request.

---

## 11. Referências

- Modelo BSI - Doc 004 - Plano de Testes. Processo de Desenvolvimento BSI, UFRN, CERS, DCT.
- Modelo YP-Agentic - Plano Geral de Testes (`tacianosilva/engenharia-software/yp-agentic/templates/plano-geral-testes.md`).
- Enunciados da disciplina (`tacianosilva/bsi-tasks`): `softwaretesting/20262/tarefas/README.md`,
  [P2.md](https://github.com/tacianosilva/bsi-tasks/blob/main/softwaretesting/20262/tarefas/P2.md) e
  [P3.md](https://github.com/tacianosilva/bsi-tasks/blob/main/softwaretesting/20262/tarefas/P3.md).
- ISO/IEC 25010:2023 — modelo de qualidade de produto (Capacidade de Interação).
- W3C — Web Content Accessibility Guidelines (WCAG) 2.2.
- Nielsen, J. — 10 Usability Heuristics for User Interface Design.
- [vision.md](../produto/visao.md) — escopo, requisitos funcionais (RF01 a RF16) e não funcionais (RNF01 a RNF07).
- [user-stories.md](../produto/user-stories.md) — US-001 a US-016 com critérios de aceitação e cenários Gherkin.
- [test-plan-iterations.md](../disciplina/iteracoes/test-plan-iterations.md) — casos de teste por iteração (PTI).
- [test-state-report.md](../disciplina/test-state-report.md) — estado atual da suíte e histórico de falhas.
- [environments.md](../desenvolvimento/ambientes.md) — ambientes local, Preview e Produção, e regras dos testes.
- [sonarqube.md](../decisoes/sonarqube.md) — configuração do SonarQube e explicação dos painéis.
