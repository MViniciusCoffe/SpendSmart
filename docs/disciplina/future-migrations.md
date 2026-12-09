# Migrações futuras

Propostas de mudança de schema que **não foram aplicadas**. Este arquivo é uma especificação
escrita, não uma migration executável: nada aqui roda sozinho.

> **Estado em 2026-11-17.** As três propostas foram resolvidas. A 3 virou uma FK composta em vez do
> trigger proposto (#78, `20261117164421_transactions_category_type_fk.sql`). O bloqueio que impedia criar migrations — `npm run dev` aplicava
> tudo no banco de produção — deixou de existir com a separação de ambientes (issue
> [#20](https://github.com/MViniciusCoffe/SpendSmart/issues/20)). Uma proposta vira migration pelo
> fluxo de [environments.md §5.2](https://github.com/MViniciusCoffe/SpendSmart/blob/disciplina-2026/docs/environments.md#52-fluxo-de-uma-mudança-de-schema).
>
> Migrations já aplicadas não devem ser reescritas: o Supabase CLI compara só a versão, então a
> mudança nunca chegaria aos bancos remotos.

---

## Estado do schema quando este documento foi escrito

> Registro histórico. O schema atual está em [database-schema.md](../arquitetura/banco-de-dados.md).

| Tabela         | Idioma das colunas de domínio                                                      | Observação         |
| -------------- | ---------------------------------------------------------------------------------- | ------------------ |
| `profiles`     | **português** — `nome_completo`, `data_nascimento`, `telefone`                     | Única tabela assim |
| `categories`   | inglês — `name`, `type`, `description`, `color`                                    |                    |
| `transactions` | inglês — `type`, `amount`, `title`, `occurred_on`, `description`, `payment_method` |                    |

Além disso, as três tabelas divergem em consistência:

- `categories.name` e `transactions.title` são obrigatórios; `description`, `color`,
  `payment_method` e `telefone` são opcionais.
- `profiles` não tem `user_id`: o próprio `id` é a chave estrangeira.
- Nenhuma tabela tem trigger de `updated_at`.

As colunas de negócio estão documentadas em [database-schema.md](../arquitetura/banco-de-dados.md).

---

## Proposta 1 — Padronizar `profiles` para inglês

> **Aplicada.** As colunas `full_name`, `birth_date` e `phone` estão na migration inicial
> `1790304277000_create_financial_schema.sql`. A migration `.js` que ainda usava os nomes em
> português foi removida em 2026-11-04 (issue #8).

Rastreabilidade: issue
[#8](https://github.com/MViniciusCoffe/SpendSmart/issues/8) (padronização de nomenclatura e colunas).

**Decisão a tomar antes de implementar:** isto quebra a API. `src/services/profileService.js` lê e
escreve os nomes em português; após a migration, toda leitura e escrita passa a usar os nomes em
inglês. Não há tradução no service layer para amortecer isso.

| Antes             | Depois       | Tipo            |
| ----------------- | ------------ | --------------- |
| `nome_completo`   | `full_name`  | `text not null` |
| `data_nascimento` | `birth_date` | `date`          |
| `telefone`        | `phone`      | `text`          |

### Script

```sql
BEGIN;

ALTER TABLE public.profiles RENAME COLUMN nome_completo TO full_name;
ALTER TABLE public.profiles RENAME COLUMN data_nascimento TO birth_date;
ALTER TABLE public.profiles RENAME COLUMN telefone TO phone;

COMMIT;
```

`profiles` tem no máximo uma linha por conta e o volume é da ordem das dezenas, então o
`ALTER TABLE ... RENAME COLUMN` não bloqueia leitura de forma relevante.

### Script reversível

```sql
BEGIN;

ALTER TABLE public.profiles RENAME COLUMN full_name TO nome_completo;
ALTER TABLE public.profiles RENAME COLUMN birth_date TO data_nascimento;
ALTER TABLE public.profiles RENAME COLUMN phone TO telefone;

COMMIT;
```

### Impacto no código

| Arquivo                          | Mudança necessária                                                                   |
| -------------------------------- | ------------------------------------------------------------------------------------ |
| `src/services/profileService.js` | `select` e `insert`/`update` passam a `full_name`, `birth_date`, `phone`             |
| `supabase/migrations/` (trigger) | `public.handle_new_user()` lê `full_name`, `birth_date`, `phone` dos metadados (#75) |
| `src/app/settings/page.js`       | se o form mantém os nomes em português, a tradução fica no service                   |

### O que verificar depois

- [ ] Login e leitura de perfil com conta existente
- [ ] Edição de perfil salvando os três campos
- [ ] Cadastro novo, confirmando que o perfil é criado com os nomes novos
- [ ] RLS de `profiles` continua valendo (o RLS compara `id`, não as colunas)
- [ ] Deleção de conta remove o perfil

---

## Proposta 2 — Trigger de `updated_at`

> **Aplicada** em `1791833057050_add_soft_delete_and_updated_at_trigger.sql`, junto com o soft
> delete (`deleted_at`).

Rastreabilidade: risco "updated_at nunca atualizado" em
[Plano de testes](https://github.com/MViniciusCoffe/SpendSmart/blob/disciplina-2026/docs/test-plan.md#6-riscos-e-contingências).

As três tabelas têm `updated_at` com `default current_timestamp`, mas nenhuma atualiza o valor em
`UPDATE`. Hoje toda a coluna registra apenas o instante da inserção.

### Script

```sql
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS \[ BEGIN   NEW.updated_at = current_timestamp;   RETURN NEW; END; \] LANGUAGE plpgsql;

CREATE TRIGGER profiles_set_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER categories_set_updated_at
  BEFORE UPDATE ON public.categories
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER transactions_set_updated_at
  BEFORE UPDATE ON public.transactions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
```

### Script reversível

```sql
DROP TRIGGER IF EXISTS profiles_set_updated_at ON public.profiles;
DROP TRIGGER IF EXISTS categories_set_updated_at ON public.categories;
DROP TRIGGER IF EXISTS transactions_set_updated_at ON public.transactions;
DROP FUNCTION IF EXISTS public.set_updated_at();
```

### Impacto no código

Nenhum. O trigger age no servidor; nenhuma chamada no frontend precisa mudar.

---

## Proposta 3 — Garantir que `transactions.type` bate com `categories.type`

> **Resolvida na #78 (2026-11-17) com uma FK composta, não com o trigger da Opção A:**
> `(category_id, user_id, type) → categories(id, user_id, type)` com `ON UPDATE CASCADE`. A FK não
> precisa de plpgsql, propaga a mudança de tipo e ainda impede transação na categoria de outro
> usuário. O texto abaixo fica como registro da análise; o estado atual está em
> [database-schema.md](https://github.com/MViniciusCoffe/SpendSmart/blob/disciplina-2026/docs/database-schema.md#publictransactions).

Rastreabilidade: RF12 do plano de testes (IT-07) e o registro em
[Plano de testes](https://github.com/MViniciusCoffe/SpendSmart/blob/disciplina-2026/docs/test-plan.md#6-riscos-e-contingências).

Hoje as duas colunas aceitam `income` ou `expense` de forma independente, e o comentário em
`1790304277000_create_financial_schema.sql` apenas informa que "a aplicação deve garantir" a coerência.
Nenhum código faz essa verificação. O resultado possível é um lançamento de despesa apontando
para uma categoria de receita, o que corrompe a agregação do dashboard.

### Opção A — trigger (recomendada)

Um trigger é preferível a uma constraint porque uma constraint `CHECK` não pode consultar outra
tabela.

```sql
CREATE OR REPLACE FUNCTION public.check_transaction_category_type()
RETURNS TRIGGER AS $$
DECLARE
  categoria_type text;
BEGIN
  SELECT type INTO categoria_type
  FROM public.categories
  WHERE id = NEW.category_id;

  IF categoria_type IS NULL THEN
    RAISE EXCEPTION 'Categoria % não existe', NEW.category_id
      USING ERRCODE = '23503';
  END IF;

  IF categoria_type <> NEW.type THEN
    RAISE EXCEPTION
      'Tipo do lançamento (%) diverge do tipo da categoria (%)', NEW.type, categoria_type
      USING ERRCODE = '23514';
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER transactions_category_type_check
  BEFORE INSERT OR UPDATE ON public.transactions
  FOR EACH ROW EXECUTE FUNCTION public.check_transaction_category_type();
```

### Script reversível

```sql
DROP TRIGGER IF EXISTS transactions_category_type_check ON public.transactions;
DROP FUNCTION IF EXISTS public.check_transaction_category_type();
```

### Impacto no código

`transactionService.createTransaction` passa a poder receber erro `23514` além de `23503` e `23505`.
O mapeamento de mensagens em `transactionService.js:48` deve tratar esse código, com texto em
português voltado ao usuário, no mesmo padrão de `categoryService.js:48,88`.

Antes de aplicar, é preciso verificar se já existem lançamentos incoerentes no banco:

```sql
SELECT t.id, t.type AS lancamento, c.type AS categoria
FROM public.transactions t
JOIN public.categories c ON c.id = t.category_id
WHERE t.type <> c.type;
```

Se a consulta devolver linhas, a migration falha até que elas sejam corrigidas.

---

## Ordem sugerida

Nenhuma proposta pendente: a Proposta 3 foi resolvida pela #78.

---

## Como aplicar

1. Issue aberta com o SQL e o critério de verificação.
2. `npm run migrations:new -- <nome>` e copiar o SQL da proposta para o arquivo criado.
3. Rodar o script de verificação de dados incoerentes (Proposta 3) em Preview e em Produção.
4. Aplicar localmente (`npm run migrations:up`; `npm run infra:reset` para conferir do zero) e em Preview
   (`npm run migrations:push -- --target preview --apply`), executando o checklist da proposta.
5. Aplicar em Produção (`--target production --apply`) depois do merge em `main`.

Não há `down`: o "script reversível" de cada proposta vira uma migration nova, se for preciso
desfazer. Fluxo completo em [environments.md §5.2](https://github.com/MViniciusCoffe/SpendSmart/blob/disciplina-2026/docs/environments.md#52-fluxo-de-uma-mudança-de-schema).
