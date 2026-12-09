# Banco de dados

Modelo de dados do SpendSmart: Supabase Auth para as contas e PostgreSQL com Row Level Security para
os dados. A fonte da verdade são os arquivos de `supabase/migrations/`, cada um com um comentário no
topo explicando o que faz e por quê. Como criar e aplicar uma migration:
[migrations.md](../desenvolvimento/migrations.md).

## 1. Identidade

O schema `auth` é do Supabase Auth: `auth.users` guarda as contas, as credenciais e as sessões. A
aplicação não escreve nele nem guarda senha paralela; o contrato é o `id` da conta autenticada.

O mesmo UUID identifica a conta e tudo que pertence a ela:

```text
auth.users.id = profiles.id = categories.user_id = transactions.user_id
```

O front-end nunca escolhe o `user_id`: ele vem da sessão, e as políticas RLS comparam essa
identidade com cada linha.

## 2. Tabelas (`public`)

```mermaid
erDiagram
  AUTH_USERS ||--|| PROFILES : "tem um perfil"
  AUTH_USERS ||--o{ CATEGORIES : "cria"
  AUTH_USERS ||--o{ TRANSACTIONS : "registra"
  CATEGORIES ||--o{ TRANSACTIONS : "classifica (mesmo dono e tipo)"

  AUTH_USERS {
    uuid id PK
  }
  PROFILES {
    uuid id PK, FK
  }
  CATEGORIES {
    bigint id PK
    uuid user_id FK
    text type
  }
  TRANSACTIONS {
    bigint id PK
    uuid user_id FK
    bigint category_id FK
    text type
  }
```

O diagrama mostra só as chaves (o `type` aparece porque faz parte da FK composta); as colunas estão
nas tabelas abaixo. Excluir a conta
(`auth.users`) apaga em cascata o resto. Uma categoria em uso não pode ser apagada fisicamente
(§3).

Todas as tabelas têm `created_at`, `updated_at` (mantido pelo trigger `update_updated_at_column()`) e
`deleted_at` (soft delete). As três estão em 3FN.

### `profiles`

| Coluna       | Tipo   | Regra                                      |
| :----------- | :----- | :----------------------------------------- |
| `id`         | `uuid` | PK e FK para `auth.users.id` (relação 1:1) |
| `full_name`  | `text` | Obrigatório                                |
| `birth_date` | `date` | Opcional                                   |
| `phone`      | `text` | Opcional                                   |

**O perfil é criado pelo banco.** O trigger `on_auth_user_created` (`AFTER INSERT ON auth.users`)
chama `public.handle_new_user()`, que insere o perfil com `full_name`, `birth_date` e `phone` dos
metadados do cadastro (`options.data` do `signUp`), na mesma transação da conta. Sem `full_name`, a
função lança `23502` e o cadastro inteiro é recusado: não existe conta sem perfil. Isso vale para
qualquer criação de usuário, inclusive o Studio e o `auth.admin.createUser` dos testes, que precisam
mandar `user_metadata: { full_name }`.

Os metadados são só a entrada do cadastro: depois dele, a fonte da verdade é `profiles`.

### `categories`

| Coluna        | Tipo     | Regra                         |
| :------------ | :------- | :---------------------------- |
| `id`          | `bigint` | PK gerada pelo banco          |
| `user_id`     | `uuid`   | FK para `auth.users.id`       |
| `name`        | `text`   | Obrigatório                   |
| `type`        | `text`   | `income` ou `expense`         |
| `description` | `text`   | Opcional                      |
| `color`       | `text`   | Hexadecimal, padrão `#FFFFFF` |

Restrições: `unique (user_id, name, type)` e `unique (id, user_id, type)` (alvo da FK composta de
`transactions`).

**Categorias padrão.** O `handle_new_user()` também cria "Receitas gerais" (`income`, `#10B981`) e
"Despesas gerais" (`expense`, `#EF4444`), para uma conta nova registrar a primeira transação sem
criar categoria antes. São categorias comuns, que podem ser editadas e excluídas. A migration que as
introduziu (`20261208165458_default_categories.sql`) fez também o backfill das contas antigas, com
`ON CONFLICT DO NOTHING`: pode rodar de novo sem duplicar, não sobrescreve a categoria de mesmo nome
que a conta já tinha e não traz de volta uma categoria padrão excluída.

### `transactions`

| Coluna           | Tipo            | Regra                              |
| :--------------- | :-------------- | :--------------------------------- |
| `id`             | `bigint`        | PK gerada pelo banco               |
| `user_id`        | `uuid`          | FK para `auth.users.id`            |
| `category_id`    | `bigint`        | FK composta com `user_id` e `type` |
| `type`           | `text`          | `income` ou `expense`              |
| `amount`         | `numeric(12,2)` | `check (amount > 0)`; nunca float  |
| `title`          | `text`          | Obrigatório                        |
| `occurred_on`    | `date`          | Obrigatório                        |
| `description`    | `text`          | Opcional                           |
| `payment_method` | `text`          | Opcional                           |

**A FK composta garante tipo e dono.**

```sql
foreign key (category_id, user_id, type) references categories (id, user_id, type)
  on update cascade on delete restrict
```

- **Tipo:** despesa em categoria de receita (ou o contrário) é recusada com `23503`, por qualquer
  caminho. O service traduz para "Categoria não encontrada.".
- **Dono:** uma transação não aponta para a categoria de outro usuário. O RLS sozinho não barrava
  isso, porque a checagem de FK ignora o RLS.
- **`ON UPDATE CASCADE`:** mudar o tipo da categoria muda o das transações dela na mesma operação,
  inclusive as excluídas. A tela de categorias pede confirmação antes, contando as duas.
- **`ON DELETE RESTRICT`:** a categoria em uso não pode ser apagada fisicamente.

## 3. Exclusão

- **Categoria e transação:** exclusão lógica, `deleted_at = now()`. As linhas continuam no
  histórico, nas somas e no dashboard (uma transação de categoria excluída mostra "Nome (deletada)").
  Listagens e formulários filtram `deleted_at IS NULL`. Uma categoria excluída pode ser restaurada.
  Não há purga automática.
- **Conta:** exclusão física, de propósito (LGPD), pela RPC `public.delete_own_account()`. Ela apaga só
  `auth.users where id = auth.uid()`, recusa a chamada sem sessão (`42501`) e tem `EXECUTE` só para
  `authenticated`. As FKs para `auth.users` têm `on delete cascade`, então perfil, categorias e
  transações somem junto.

## 4. Índices

| Índice                                              | Para quê                                 |
| :-------------------------------------------------- | :--------------------------------------- |
| `categories_user_id_idx (user_id)`                  | Categorias da conta                      |
| `transactions_user_date_idx (user_id, occurred_on)` | Transações por período                   |
| `transactions_user_type_idx (user_id, type)`        | Receitas ou despesas da conta            |
| `transactions_category_idx (category_id)`           | Transações de uma categoria              |
| `idx_*_active` (parciais, `deleted_at IS NULL`)     | Só os registros ativos, nas três tabelas |

## 5. Segurança

### Row Level Security

As três tabelas têm uma política `FOR ALL` comparando o dono com a sessão:

```sql
profiles:     USING (id = auth.uid())      WITH CHECK (id = auth.uid())
categories:   USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid())
transactions: USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid())
```

O `USING` filtra a leitura e o `WITH CHECK` valida a escrita, então um `UPDATE` não move uma linha
para outro dono. O RLS é a última barreira, não a única: os services também filtram por
`session.user.id` em toda leitura e escrita.

### Privilégios por papel

| Papel           | Tabelas                                | Quem usa                        |
| :-------------- | :------------------------------------- | :------------------------------ |
| `anon`          | nenhum (`42501`)                       | Visitante sem sessão            |
| `authenticated` | `SELECT, INSERT, UPDATE, DELETE` + RLS | O app, com a sessão do usuário  |
| `service_role`  | `SELECT, INSERT, UPDATE, DELETE`       | Só os testes, no Supabase local |

- **`profiles`:** o `authenticated` tem só `SELECT` e `UPDATE (full_name, birth_date, phone)`. O
  perfil nasce do trigger e some com a conta; sem `INSERT`, `DELETE` nem `UPDATE` em `deleted_at`,
  nenhuma conta fica sem perfil.
- **`anon`** só pode chamar `public.health_check()`, usada pelo `/api/status` e pelo `/health`: ela
  confere pelo catálogo que as tabelas existem, sem ler nenhuma linha, e roda como `SECURITY INVOKER`.
- **Funções `SECURITY DEFINER`** (`handle_new_user`, `delete_own_account`) rodam como o dono e ignoram
  o RLS. Por isso usam `search_path = ''`, nomes totalmente qualificados e `EXECUTE` explícito
  (`REVOKE ... FROM PUBLIC`). O corpo é `plpgsql`, que só resolve nomes ao executar: assim a migration
  roda também num Postgres sem `auth.users`.
- **Tabela nova** precisa de `REVOKE ALL ... FROM anon` e `GRANT` explícito na própria migration: o
  padrão do schema `public` no Supabase dá tudo ao `anon`.

## 6. O que só existe no Supabase

FKs para `auth.users`, RLS, políticas, `GRANT`s, o trigger de cadastro e as RPCs ficam dentro de
`IF to_regclass('auth.users') IS NOT NULL`, para as migrations rodarem também no pg-mem e no Postgres
puro. Consequência: **nesses bancos não há isolamento entre usuários.** RLS, trigger e RPCs só se
testam no Supabase local ([estratégia de testes](../testes/estrategia.md#3-integração)).
