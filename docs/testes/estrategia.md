# Estratégia de testes

O que cada nível de teste cobre, onde fica e as regras para escrever um teste novo. Comandos e
pré-requisitos de cada suíte: [como-rodar.md](../desenvolvimento/como-rodar.md#4-executar-os-testes).
Este documento não registra contagem de testes: o número atual é o que o Jest e o Playwright
mostram ao rodar.

## 1. Níveis

| Nível                 | Pasta                         | Alvo                                                           |
| :-------------------- | :---------------------------- | :------------------------------------------------------------- |
| Unidade               | `tests/unit/`                 | `src/services/` e `src/lib/` com o Supabase mockado            |
| Mutação               | `src/services/` (Stryker)     | Eficácia da suíte de unidade ([mutacao.md](mutacao.md))        |
| Integração (pg-mem)   | `tests/integration/postgres/` | Constraints, FKs e unicidade, com o schema montado dos `.sql`  |
| Integração (Supabase) | `tests/integration/supabase/` | RLS, triggers, RPCs, privilégios e cascatas reais              |
| Regressão             | `tests/regression/`           | Um teste por defeito corrigido                                 |
| Sistema (E2E)         | `tests/e2e/`                  | Fluxos críticos no navegador e acessibilidade, no CI           |
| Aceitação (use cases) | `tests/acceptance/`           | Uma spec por user story, em qualquer ambiente (`npm run demo`) |
| Carga                 | `tests/load/`                 | k6 contra o build local ([carga.md](carga.md))                 |

O front-end (`src/app/`, `src/components/`) não tem teste de componente: o comportamento da interface
é coberto pelo E2E e pela aceitação, por fluxo, não por linha. A cobertura medida (e exigida em
100%) é a de `src/services/`.

## 2. Unidade

**Alvo:** os services com o cliente Supabase mockado. Todo teste de service cobre:

1. recusa sem sessão;
2. filtro pelo `user_id` da sessão;
3. tradução dos erros do Postgres (`23503`, `23505`, genérico) para mensagem em português;
4. retorno em DTO (o mapper de `src/services/utils/mappers.js`), nunca a linha crua;
5. escrita na tabela certa.

**O mock do Supabase precisa de factory, e o falso nasce dentro dela.** Duas razões:

- `src/lib/supabase.js` chama `createClient` no import, e sem variáveis de ambiente isso lança
  `supabaseUrl is required`. Sem factory, o Jest executa o módulo real para gerar o automock, e o
  arquivo morre com `Tests: 0 total`.
- O `jest.mock` é içado para o topo do arquivo. Uma factory que referencia uma `const` declarada no
  arquivo cai na zona morta temporal (`ReferenceError: Cannot access 'X' before initialization`).

```js
jest.mock("@/lib/supabase", () => ({
  supabase: {
    from: jest.fn(),
    auth: { getSession: jest.fn() }
  }
}))

import { supabase } from "@/lib/supabase"

beforeEach(() => {
  jest.clearAllMocks()
  supabase.auth.getSession.mockResolvedValue({ data: { session: { user: { id: "u1" } } } })
})
```

Os helpers de `tests/helpers/supabase.js` (`criarBuilder`, `comSessao`, `semSessao`, `linhaTransacao`
e afins) montam o builder encadeado e as linhas de exemplo. `global.fetch` é mockado com
`jest.spyOn(global, "fetch")`.

## 3. Integração

Casos que nenhum mock reproduz, porque a regra vive no banco:

| ID    | Caso                                                     | Onde                                                           |
| :---- | :------------------------------------------------------- | :------------------------------------------------------------- |
| IT-01 | Isolamento de leitura entre dois usuários (RLS)          | `supabase/rls.test.js`, comparando o conjunto exato            |
| IT-02 | Isolamento de escrita entre dois usuários (`WITH CHECK`) | `supabase/rls.test.js`                                         |
| IT-03 | Exclusão de conta remove tudo em cascata                 | `supabase/account.test.js`                                     |
| IT-04 | Exclusão física de categoria em uso é rejeitada          | `postgres/categoryConstraints.test.js`                         |
| IT-05 | Categoria única por (usuário, nome, tipo)                | `postgres/categoryConstraints.test.js`                         |
| IT-06 | `amount` maior que zero                                  | `postgres/*Registration.test.js`                               |
| IT-07 | Tipo e dono da transação batem com a categoria (#78)     | pg-mem e `supabase/categoryService.test.js` (cascata)          |
| IT-08 | Cadastro cria Auth e perfil numa operação só (trigger)   | `supabase/account.test.js`                                     |
| IT-09 | `delete_own_account()` só apaga a conta da sessão        | `supabase/account.test.js`                                     |
| IT-10 | Migrations aplicam do zero                               | pg-mem monta o schema; o job `rls` do CI roda `supabase start` |
| IT-11 | Categorias padrão no cadastro e no backfill (#116)       | `supabase/defaultCategories.test.js`                           |

Regras:

- **Isolamento entre usuários só se testa no Supabase.** No pg-mem e no Postgres puro não há
  `auth.users`, e o guard das migrations pula o RLS: o teste passaria vazando dados.
- O pg-mem monta o schema lendo os `.sql` e descartando RLS, políticas, `GRANT`s, triggers e funções.
  Ele não implementa `ON UPDATE CASCADE` nem `CROSS JOIN`.
- As suítes que falam com o Supabase recusam URL que não seja `127.0.0.1`/`localhost`, e criam e
  apagam os próprios usuários. O `tests/integration/db.js` recusa um banco real com contas de e-mail,
  porque o `beforeEach` apaga as tabelas inteiras.
- Uma conta nova já tem as duas categorias padrão. Teste que conta categorias usa o helper
  `removeDefaultCategories` de `tests/helpers/factory.js`.

## 4. Regressão

Todo defeito corrigido ganha um teste em `tests/regression/`, nomeado pela issue
(`issue10-21-transactionService.test.js`), ou pelo assunto quando não há issue.

**Exceção:** quando só o banco real mostra o defeito (por exemplo, o `ON UPDATE CASCADE`, que o
pg-mem não implementa), a regressão fica em `tests/integration/supabase/`, com a issue no nome do
teste. Um mock em `tests/regression/` só repetiria o teste de unidade sem ver o defeito.

O `tests/regression/authcontext-loading-race.test.js` é o único teste com React renderizado, no
ambiente `jsdom` só daquele arquivo, sem Testing Library
([ferramentas.md §32](../decisoes/ferramentas.md#32-jest-environment-jsdom-para-a-regressão-do-authcontext-sem-testing-library)).

## 5. Sistema (E2E)

Playwright contra o build de produção (`next start` na porta 3100) e o Supabase local, nunca contra a
Vercel. O build de produção é usado porque, no `next dev`, o Fast Refresh recarregava `/login` em
laço. Roda no CI, no job `rls + e2e`.

| Spec                           | O que cobre                                                     |
| :----------------------------- | :-------------------------------------------------------------- |
| `st-01-cadastro-login.spec.js` | Cadastro e login (US-001, US-002)                               |
| `st-02-despesa.spec.js`        | Registrar e consultar despesa (US-013)                          |
| `st-04-troca-usuario.spec.js`  | Troca de usuário na mesma aba e logout em outra aba (#76, #67)  |
| `us-003-perfil.spec.js`        | Perfil pela tela de configurações                               |
| `us-004-excluir-conta.spec.js` | Exclusão de conta pela tela, com a cascata conferida no banco   |
| `health.spec.js`               | `/health` com o banco e o Auth reais                            |
| `a11y-audit.spec.js`           | WCAG 2.2 A/AA e `heading-order` nas telas principais (axe-core) |

Regras: seletores por papel e rótulo acessível; espera por estado, nunca por tempo fixo; usuários
`e2e-<execução>-...@test.local` criados e apagados pela própria execução. A pasta `tests/e2e/` é
ignorada pelo Jest, cujo padrão também casaria `*.spec.js`.

Uma regressão de acessibilidade falha o CI. Regras `best-practice` do axe além do `heading-order`
não foram avaliadas e ficam de fora.

## 6. Aceitação dos use cases

Uma spec Playwright por user story em `tests/acceptance/us-NNN.spec.js`. Cada teste começa pelo ID
do critério de [user-stories.md](../produto/user-stories.md), então o relatório HTML é a lista de
critérios aprovados. O catálogo `tests/acceptance/use-cases.js` diz o que cada US testa e quais
critérios ficam fora do navegador, com o teste que os cobre (`npm run demo -- --lista`).

Diferenças em relação ao E2E:

- **Roda em qualquer ambiente:** local, Preview (`--alvo preview --url …`) e produção
  (`--alvo producao`, pede confirmação). Nada usa a chave secreta: cada spec cadastra uma conta
  `demo-<execução>-usNNN@example.com` pela tela e a exclui pela tela no fim.
- **Uma conta por spec**, com os testes do arquivo em série: o Supabase hospedado limita cadastros e
  logins por IP a cada poucos minutos.
- **Não substitui o E2E:** só olha a tela e não roda no CI.

## 7. Matriz por user story

Onde cada US é verificada além da aceitação, que cobre todas. Detalhe por critério em
[user-stories.md](../produto/user-stories.md).

| US                       | Unidade | Integração   | E2E                    |
| :----------------------- | :------ | :----------- | :--------------------- |
| US-001 Criar conta       | x       | IT-08, IT-11 | ST-01                  |
| US-002 Entrar            | x       |              | ST-01                  |
| US-003 Perfil            | x       |              | `us-003-perfil`        |
| US-004 Excluir conta     | x       | IT-03, IT-09 | `us-004-excluir-conta` |
| US-005 Privacidade       |         | IT-01, IT-02 | ST-04                  |
| US-006 Criar categoria   | x       | IT-05        |                        |
| US-007 Listar categorias | x       | IT-01, IT-11 |                        |
| US-008 Alterar categoria | x       | IT-07        |                        |
| US-009 Excluir categoria | x       | IT-04        |                        |
| US-010 Registrar receita | x       | IT-06        |                        |
| US-011 Listar receitas   | x       | IT-01        |                        |
| US-012 Excluir receita   | x       |              |                        |
| US-013 Registrar despesa | x       | IT-06        | ST-02                  |
| US-014 Listar despesas   | x       | IT-01        | ST-02                  |
| US-015 Excluir despesa   | x       |              |                        |
| US-016 Dashboard         |         | IT-07        |                        |

## 8. Requisitos não funcionais

Os IDs vêm do [documento de visão](../produto/visao.md).

| ID    | Requisito                                                                               | Como se verifica                                              |
| :---- | :-------------------------------------------------------------------------------------- | :------------------------------------------------------------ |
| RNF01 | Node.js sem servidor HTTP próprio; só as rotas serverless de `src/app/api/` e `/health` | Inspeção de `package.json` e `src/app/`                       |
| RNF02 | Comunicação em JSON                                                                     | `api-admin-client-and-status.test.js`, `health-route.test.js` |
| RNF03 | PostgreSQL com constraints e índices por migration                                      | IT-04, IT-05, IT-06, IT-10                                    |
| RNF04 | Sessão do Supabase Auth; nenhum dado de um usuário visível a outro                      | IT-01, IT-02, IT-08, IT-09, ST-04                             |
| RNF05 | CORS configurado no painel do Supabase, não no código                                   | Configuração do projeto                                       |
| RNF06 | Porta 3000 em desenvolvimento; a Vercel não expõe porta                                 | [ambientes.md](../desenvolvimento/ambientes.md)               |
| RNF07 | Interface, regra de negócio, cliente e rotas separados em camadas                       | `check-agents.js` e revisão                                   |

**RNF04 é o requisito de segurança central**, e se verifica pelo resultado, não pela presença do
mecanismo: uma consulta do usuário A não pode devolver linha do usuário B.

## 9. Riscos

| Risco                                             | Mitigação                                                                             |
| :------------------------------------------------ | :------------------------------------------------------------------------------------ |
| RLS só existe se `auth.users` existir             | Isolamento só se testa no Supabase local (IT-01, IT-02)                               |
| Teste destrutivo apontado para um banco com dados | `db.js` recusa banco com contas reais; suítes do Supabase e E2E recusam URL não local |
| Funções `SECURITY DEFINER` ignoram o RLS          | `search_path = ''`, `EXECUTE` explícito e `account.test.js` com duas contas           |
| E2E instável                                      | Usuário próprio por execução, seletores acessíveis, espera por estado                 |
| Front-end fora da cobertura medida                | E2E e aceitação cobrem o comportamento; teste de componente só se um defeito pedir    |
