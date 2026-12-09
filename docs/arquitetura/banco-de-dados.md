# Esquema de banco de dados

Este documento descreve o modelo de dados do SpendSmart com Supabase Auth e Supabase PostgreSQL.
As migrações correspondentes estão em `supabase/migrations/`:

| Migration                                                          | O que faz                                                                                                                         |
| :----------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------- |
| `1790304277000_create_financial_schema.sql`                        | Cria as três tabelas de domínio, restrições (_constraints_), índices, chaves estrangeiras para `auth.users` e as políticas RLS.   |
| `1790304277043_add-rbac-permissions.sql`                           | Concede `GRANT` a `service_role` e `authenticated` sobre as tabelas e sequências.                                                 |
| `1791833057050_add_soft_delete_and_updated_at_trigger.sql`         | Adiciona `deleted_at` (soft delete), índices parciais de registros ativos e o trigger de `updated_at` nas três tabelas.           |
| `20261106031517_restrict_table_grants.sql`                         | Troca o `GRANT ALL` por `SELECT, INSERT, UPDATE, DELETE` para `authenticated` e `service_role`, e tira todo privilégio do `anon`. |
| `20261106150417_add_health_check.sql`                              | Cria a função `public.health_check()`, que o `/api/status` chama com a chave pública (`EXECUTE` para `anon`).                     |
| `20261117144356_create_profile_trigger_and_delete_own_account.sql` | Cria o trigger `on_auth_user_created` (perfil a partir dos metadados do cadastro) e a RPC `public.delete_own_account()` (#75).    |
| `20261117164421_transactions_category_type_fk.sql`                 | Troca a FK `transactions_category_fk` pela composta `(category_id, user_id, type)`, com `ON UPDATE CASCADE` (#78, IT-07).         |
| `20261208165458_default_categories.sql`                            | O trigger de cadastro passa a criar as categorias padrão, e um backfill as dá às contas que já existiam (#116, IT-11).            |

Todas são aplicadas pelo Supabase CLI (local, Preview, Produção e o Postgres do compose); ver
[environments.md §5](../desenvolvimento/ambientes.md#5-migrations).

> A segunda migração só tem efeito no Supabase: como `auth.users` não existe no PostgreSQL
> local, todo o seu corpo fica dentro de um `IF` que não é satisfeito. Ver §7.

## Esquemas do Supabase

O PostgreSQL organiza objetos em esquemas (_schemas_). Neste projeto, os dois esquemas relevantes são:

### `auth`

O esquema `auth` é gerenciado pelo Supabase Auth. A tabela `auth.users` representa as contas autenticadas.

Informações conceituais disponíveis:

| Campo       | Função                                                    |
| :---------- | :-------------------------------------------------------- |
| `id`        | UUID único da conta e identidade usada nas políticas RLS. |
| `email`     | E-mail da conta, gerenciado pelo Auth.                    |
| credenciais | Gerenciadas e protegidas pelo Supabase Auth.              |
| sessão      | Tokens e estado de autenticação gerenciados pelo Auth.    |

A aplicação não deve criar `auth.users`, armazenar uma senha paralela ou depender da estrutura interna completa dessa tabela. O contrato usado pela aplicação é o `id` autenticado e, quando necessário, o e-mail fornecido pelo Auth.

### `public`

O esquema `public` contém as tabelas de domínio da aplicação:

```text
public.profiles
public.categories
public.transactions
```

O esquema não é uma tabela. Ele funciona como um namespace que organiza as tabelas.

## Modelo de identidade

O mesmo UUID identifica a conta autenticada e os registros pertencentes a ela:

```text
auth.users.id = profiles.id
auth.users.id = categories.user_id
auth.users.id = transactions.user_id
```

O _frontend_ nunca escolhe nem incrementa `user_id`. O usuário é identificado pela sessão do Supabase Auth, e as políticas RLS comparam essa identidade com cada registro.

> Essas igualdades só se sustentam no Supabase. No PostgreSQL local não existe `auth.users`, e
> portanto não existem nem a FK que liga as tabelas a ele, nem o RLS. Ver §7.

## Tabelas públicas

### `public.profiles`

Perfil complementar da conta autenticada. Não armazena senha.

| Coluna            | Tipo          | Regra                                                            |
| :---------------- | :------------ | :--------------------------------------------------------------- |
| `id`              | `uuid`        | PK; FK para `auth.users.id`, criada apenas no Supabase (ver §7). |
| `nome_completo`   | `text`        | Obrigatório.                                                     |
| `data_nascimento` | `date`        | Opcional.                                                        |
| `telefone`        | `text`        | Opcional.                                                        |
| `created_at`      | `timestamptz` | Padrão `now()`.                                                  |
| `updated_at`      | `timestamptz` | Padrão `now()`.                                                  |

O `profiles.id` recebe o UUID criado pelo Supabase Auth. Ele não possui UUID aleatório automático.

**Criado pelo banco (#75).** O trigger `on_auth_user_created` (`AFTER INSERT ON auth.users`) chama
`public.handle_new_user()`, que insere o perfil com `full_name`, `birth_date` e `phone` de
`raw_user_meta_data` (os `options.data` do `signUp`) na mesma transação do usuário do Auth. Sem
`full_name` (ausente ou em branco) a função lança erro `23502` e o cadastro inteiro é recusado: toda
conta tem perfil, e não existe conta órfã no Auth (#25). `birth_date` e `phone` vazios viram `null`.
Isso vale para qualquer criação de usuário, inclusive o "Add user" do Studio e o
`auth.admin.createUser` dos testes, que precisam mandar `user_metadata: { full_name }`.

**Categorias padrão (#116).** Na mesma transação, o `handle_new_user()` cria duas categorias:
"Receitas gerais" (`income`, `#10B981`) e "Despesas gerais" (`expense`, `#EF4444`). Assim, uma conta
nova consegue registrar a primeira transação sem criar categoria antes. Elas são categorias comuns,
que podem ser editadas e excluídas. A migration `20261208165458_default_categories.sql` também fez
o _backfill_: deu as duas às contas que já existiam, a partir de `auth.users`, com
`ON CONFLICT (user_id, name, type) DO NOTHING`. Com isso o backfill pode rodar de novo sem duplicar
nada, não sobrescreve a categoria de mesmo nome e tipo que a conta já tinha e não traz de volta uma
categoria padrão excluída (o soft delete mantém a linha, e a `unique` vale para ela). A função vem
antes do backfill na migration: na ordem inversa, uma conta criada entre os dois passos ficaria sem
categoria.

Os metadados são só a entrada do cadastro: o trigger os lê uma vez, e a edição em configurações muda
apenas `profiles`. Depois do cadastro, `raw_user_meta_data` pode divergir do perfil; a fonte da
verdade é `profiles`.

> `profiles` é a única tabela com colunas de domínio em português. `categories` e `transactions`
> usam inglês. A padronização proposta está em
> [Migrações Futuras](../disciplina/future-migrations.md#proposta-1--padronizar-profiles-para-inglês).

### `public.categories`

Categorias usadas para classificar transações.

| Coluna        | Tipo          | Regra                                 |
| :------------ | :------------ | :------------------------------------ |
| `id`          | `bigint`      | PK gerada pelo banco.                 |
| `user_id`     | `uuid`        | FK para `auth.users.id`, obrigatório. |
| `name`        | `text`        | Obrigatório.                          |
| `type`        | `text`        | `income` ou `expense`.                |
| `description` | `text`        | Opcional.                             |
| `color`       | `text`        | Cor hexadecimal, padrão `#FFFFFF`.    |
| `created_at`  | `timestamptz` | Padrão `now()`.                       |
| `updated_at`  | `timestamptz` | Padrão `now()`.                       |

Regras:

```sql
check (type in ('income', 'expense'))
unique (user_id, name, type)
```

### `public.transactions`

Um lançamento financeiro. A coluna `type` diferencia entrada e saída:

- `income`: dinheiro recebido pelo usuário;
- `expense`: dinheiro pago pelo usuário.

| Coluna           | Tipo            | Regra                                 |
| :--------------- | :-------------- | :------------------------------------ |
| `id`             | `bigint`        | PK gerada pelo banco.                 |
| `user_id`        | `uuid`          | FK para `auth.users.id`, obrigatório. |
| `category_id`    | `bigint`        | FK composta com `user_id` e `type`.   |
| `type`           | `text`          | `income` ou `expense`.                |
| `amount`         | `numeric(12,2)` | Maior que zero.                       |
| `title`          | `text`          | Nome ou fonte do lançamento.          |
| `occurred_on`    | `date`          | Data do lançamento.                   |
| `description`    | `text`          | Opcional.                             |
| `payment_method` | `text`          | Opcional.                             |
| `created_at`     | `timestamptz`   | Padrão `now()`.                       |
| `updated_at`     | `timestamptz`   | Padrão `now()`.                       |

Regras:

```sql
check (type in ('income', 'expense'))
check (amount > 0)
```

O banco garante que a transação tem o tipo e o dono da categoria (#78): a FK `transactions_category_fk`
é composta, `(category_id, user_id, type) → categories(id, user_id, type)`, sobre a restrição
`categories_id_user_type_key UNIQUE (id, user_id, type)`.

```sql
foreign key (category_id, user_id, type) references categories (id, user_id, type)
  on update cascade on delete restrict
```

- **Tipo:** despesa em categoria de receita (ou o contrário) é recusada com `23503`, por qualquer
  caminho (service, SQL Editor, script). O service traduz para "Categoria não encontrada.".
- **Dono:** uma transação não pode apontar para a categoria de outro usuário. O RLS sozinho não
  barrava isso: o `WITH CHECK` olha o `user_id` da transação, e a checagem de FK ignora o RLS.
- **`ON UPDATE CASCADE`:** mudar o tipo da categoria muda o das transações dela na mesma operação,
  inclusive as excluídas (soft delete), que também precisam cumprir a regra. É o que atende a
  CA-008.03; o `categoryService` não faz mais a segunda escrita. Como as excluídas também mudam, o
  diálogo de confirmação da tela de categorias conta as duas (`countTransactions(id, { deleted:
true })`) e cita as excluídas à parte.
- **`ON DELETE RESTRICT`**, como antes (IT-04).
- O pg-mem não implementa `ON UPDATE CASCADE` (recusa o `UPDATE` da categoria): a propagação é
  testada só no Supabase local (`tests/integration/supabase/categoryService.test.js`).

## Diagrama entidade-relacionamento

```mermaid
erDiagram
  AUTH_USERS {
    uuid id PK
    string email
  }

  PROFILES {
    uuid id PK
    string nome_completo
    date data_nascimento
    string telefone
    datetime created_at
    datetime updated_at
  }

  CATEGORIES {
    bigint id PK
    uuid user_id FK
    string name
    string type
    string description
    string color
    datetime created_at
    datetime updated_at
  }

  TRANSACTIONS {
    bigint id PK
    uuid user_id FK
    bigint category_id FK
    string type
    numeric amount
    string title
    date occurred_on
    string description
    string payment_method
    datetime created_at
    datetime updated_at
  }

  AUTH_USERS ||--|| PROFILES : owns
  AUTH_USERS ||--o{ CATEGORIES : owns
  AUTH_USERS ||--o{ TRANSACTIONS : records
  CATEGORIES ||--o{ TRANSACTIONS : classifies
```

## Relacionamentos e exclusão

- Uma conta autenticada possui um perfil.
- Uma conta pode possuir várias categorias.
- Uma conta pode possuir várias transações.
- Uma categoria pode classificar várias transações.
- A exclusão da conta usa `on delete cascade` para seus dados privados (Supabase). Ela é física de
  propósito (LGPD) e feita pela RPC `public.delete_own_account()` (#75): `SECURITY DEFINER`, apaga só
  `auth.users where id = auth.uid()`, recusa a chamada sem sessão (`42501`) e tem `EXECUTE` só para
  `authenticated`. Testada em `tests/integration/supabase/account.test.js` (IT-03).
- A exclusão de categoria pela aplicação é lógica (`deleted_at`), mesmo com transações vinculadas; `on delete restrict` impede apenas o `DELETE` físico, então transações nunca são apagadas silenciosamente.
- **Soft delete:** exclusão de perfil, categoria ou transação define `deleted_at = now()`; registros permanecem no histórico, somas e dashboards. Listagens e dropdowns filtram `deleted_at IS NULL`. Purge real ocorre via job noturno (`deleted_at > 30 dias`).
- Categoria e transação têm o mesmo dono e o mesmo tipo, garantido pela FK composta (#78).

## Esquema Relacional (3FN)

```text
users(id, email)
profiles(id*, nome_completo, data_nascimento, telefone, created_at, updated_at)
  Nota: o id é PK e FK ao mesmo tempo, garantindo a relação 1:1 com users.
categories(id, user_id*, name, type, description, color, created_at, updated_at)
  user_id referencia users(id)
transactions(id, user_id*, category_id*, type, amount, title, occurred_on, description, payment_method, created_at, updated_at)
  user_id referencia users(id)
  category_id referencia categories(id)
```

`users` corresponde a `auth.users`, gerenciada pelo Supabase. As três tabelas estão em 3FN: não há
dependência transitiva entre colunas não chave, e todo atributo não chave depende da chave
inteira da sua tabela.

## Índices

Índices aceleram consultas frequentes sem alterar os dados. A migração cria:

```sql
create index categories_user_id_idx on public.categories (user_id);
create index transactions_user_date_idx on public.transactions (user_id, occurred_on);
create index transactions_user_type_idx on public.transactions (user_id, type);
create index transactions_category_idx on public.transactions (category_id);
```

## Row Level Security

RLS significa _Row Level Security_ (Segurança em Nível de Linha). Com RLS, o banco aplica regras por linha e impede que um usuário leia ou altere registros de outro usuário.

Políticas criadas em `1790304277000_create_financial_schema.sql`, dentro do bloco guardado por `auth.users`:

```sql
profiles:     USING      (id = auth.uid()) WITH CHECK (id = auth.uid())
categories:   USING      (user_id = auth.uid()) WITH CHECK (user_id = auth.uid())
transactions: USING      (user_id = auth.uid()) WITH CHECK (user_id = auth.uid())
```

As três são `FOR ALL`. O `USING` filtra a leitura e o `WITH CHECK` valida a escrita, então um
`UPDATE` não consegue mover um registro para fora do próprio `user_id`.

As políticas usam a identidade da sessão do Supabase Auth. Elas não confiam em um `user_id` enviado pelo _frontend_.

### Privilégios por papel

Definidos de forma explícita em `20261106031517_restrict_table_grants.sql`, iguais em todos os
ambientes (antes dependiam dos privilégios padrão de cada projeto Supabase):

| Papel           | `profiles`, `categories`, `transactions` | Quem usa                                              |
| :-------------- | :--------------------------------------- | :---------------------------------------------------- |
| `anon`          | nenhum (`42501 permission denied`)       | Visitante sem sessão; nenhuma página pública consulta |
| `authenticated` | `SELECT, INSERT, UPDATE, DELETE` + RLS   | O app, com a sessão do usuário (exceto `profiles`)    |
| `service_role`  | `SELECT, INSERT, UPDATE, DELETE`         | Só os testes, no Supabase local (ignora RLS)          |

**`profiles` (#75):** o `authenticated` tem só `SELECT` e `UPDATE (full_name, birth_date, phone)`.
O perfil nasce do trigger e some com a conta; sem `INSERT`, `DELETE` e `UPDATE` em `deleted_at`, o
usuário não fica com conta sem perfil. Testado em `tests/integration/supabase/account.test.js`.

O privilégio decide se o papel pode tocar na tabela; o RLS decide quais linhas. O `anon` é barrado
pelos dois. O teste "Anon (sem sessão)" de `tests/integration/supabase/rls.test.js` cobre isso.

A única coisa que o `anon` pode chamar é `public.health_check()` (`20261106150417_add_health_check.sql`),
usada pelo `/api/status`. Ela confirma pelo catálogo (`to_regclass`) que as três tabelas existem, sem
ler nenhuma linha, e roda como `SECURITY INVOKER`: não precisa de privilégio em tabela, então não
abre nada além de "o banco responde e o schema está lá".

**Funções `SECURITY DEFINER`** (`handle_new_user`, `delete_own_account`) rodam com o dono
(`postgres`), por isso usam `search_path = ''` e nomes totalmente qualificados. O corpo é `plpgsql`,
que só resolve nomes ao executar: no Postgres puro não há `auth.users` nem `auth.uid()`, e uma função
`sql` falharia no `CREATE`. Quem pode chamar é dito explicitamente (`REVOKE ... FROM PUBLIC`).

**Tabela nova:** a migration traz `REVOKE ALL ... FROM anon` e o `GRANT` explícito para
`authenticated`/`service_role` (dentro da guarda de `auth.users`). O padrão do schema `public` no
Supabase CLI dá todos os privilégios ao `anon`, e foi assim que o banco local ficou diferente da
Produção até 2026-11-06. Exceção prevista: a tabela `incidents` da página `/status` (inspirada na
página de status do GitHub, ainda não criada) é pública por natureza e o `/api/status` só usa a chave
pública, então ela precisa de `GRANT SELECT` ao `anon` e de uma política de leitura `USING (true)`.

O RLS é a última barreira, não a única. Os _services_ filtram por `user_id` explicitamente em toda
leitura e escrita, conforme os `.eq("user_id", session.user.id)` de `src/services/categoryService.js` e
`src/services/transactionService.js`.

## Limites conhecidos

Registrados aqui para que ninguém os descubra em produção:

| Limite                                                            | Consequência                                                                                                                              |
| :---------------------------------------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------- |
| O RLS só é criado se `auth.users` existir.                        | No PostgreSQL local (Docker Compose) **nunca** é aplicado. Um banco local tem zero isolamento entre usuários.                             |
| O isolamento entre dois usuários é testado **apenas localmente**. | Existe `tests/integration/supabase/rls.test.js` (12 testes) que valida IT-01/IT-02 contra Supabase CLI local. Não roda no CI (issue #30). |
| `profiles` usa português; as outras duas, inglês.                 | Inconsistência de nomenclatura. Issue [#8](https://github.com/MViniciusCoffe/SpendSmart/issues/8).                                        |

As pendências acima têm script pronto em [Future Migrations](../disciplina/future-migrations.md).

**Resolvido (Fase 3):**

- `updated_at` não tinha _trigger_ → implementado via trigger `update_updated_at_column()` nas 3 tabelas.
- Soft delete não existia → implementado via coluna `deleted_at` + índices parciais `*_active` + filtro `deleted_at IS NULL` nos services.

**Resolvido (#78, 2026-11-17):**

- `transactions.type` não era validado contra `categories.type` → FK composta
  `(category_id, user_id, type)`, que também impede transação na categoria de outro usuário.

**Resolvido (Fase 4):**

- RLS nunca validado → implementado `tests/integration/supabase/rls.test.js` testando isolamento entre 2 usuários reais no Supabase CLI local.

## Ambiente local e Supabase

O PostgreSQL local valida tabelas, restrições (_constraints_), índices e migrações. O Supabase adiciona `auth.users`, `auth.uid()`, RLS e os `GRANT` de `service_role` e `authenticated`. Por isso, as duas migrações verificam se `auth.users` existe antes de criar essas referências, usando o _guard_ `IF to_regclass('auth.users') IS NOT NULL` (`1790304277000_create_financial_schema.sql` e `1790304277043_add-rbac-permissions.sql`).

O efeito colateral do _guard_ é que **o banco local não tem RLS nem FK para `auth.users`**. Isso é
aceito como consequência de rodar a mesma migração em dois motores, e está registrado na issue
[#20](https://github.com/MViniciusCoffe/SpendSmart/issues/20). O isolamento entre dois usuários
precisa ser validado em um projeto Supabase antes da entrega.
