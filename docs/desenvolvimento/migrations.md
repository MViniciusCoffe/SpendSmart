# Migrations

O schema do banco vive **só** em `supabase/migrations/<timestamp>_<nome>.sql`, aplicados pelo
Supabase CLI em todos os alvos. Cada banco guarda o próprio histórico em
`supabase_migrations.schema_migrations`. O que o schema contém: [banco-de-dados.md](../arquitetura/banco-de-dados.md).

## 1. Comandos

| Alvo                    | Comando                                                                |
| ----------------------- | ---------------------------------------------------------------------- |
| Criar migration         | `npm run migrations:new -- <nome>`                                     |
| Supabase local          | `npm run migrations:up` (pendentes) ou `npm run infra:reset` (do zero) |
| Preview                 | `npm run migrations:push -- --target preview [--apply]`                |
| Produção                | pelo `deploy.yml` ([deploy.md](deploy.md)); à mão só em emergência     |
| Postgres puro (compose) | `npm run migrations:push -- --target docker [--apply]`                 |
| Ver histórico           | `npm run migrations:list -- --target <alvo>`                           |

O `scripts/db-migrations.js` exige `--target` (não há alvo padrão), lê a `DATABASE_URL` do
`.env.<alvo>.remote`, faz **dry-run** a menos que receba `--apply`, e mesmo com `--apply` o CLI ainda
pede confirmação `Y/n`.

**O dry-run não testa a migration.** Ele só compara as versões da pasta com o histórico do banco; o
SQL não é executado, e uma migration com erro passa nele. O SQL se testa assim:

| Verificação                         | O que pega                                                       | Dados locais |
| ----------------------------------- | ---------------------------------------------------------------- | ------------ |
| `npm run test:integration` (pg-mem) | Tabelas, constraints e FKs (o pg-mem monta o schema dos `.sql`)  | Não toca     |
| `npm run migrations:up`             | O SQL real, com RLS, grants e triggers, só nas versões pendentes | Preserva     |
| `npm run infra:reset`               | A sequência inteira do zero, como num ambiente novo              | **Apaga**    |
| `migrations:push` (dry-run)         | Quais versões faltam no banco remoto (somente leitura)           | Não toca     |

## 2. Fluxo de uma mudança de schema

```bash
npm run migrations:new -- add_algo               # cria supabase/migrations/<timestamp>_add_algo.sql
npm run migrations:up                            # aplica no banco local, preservando os dados
npm run test:integration                         # pg-mem
npm run test:integration:supabase                # RLS, triggers e privilégios reais
npm run infra:reset                              # antes do PR: tudo do zero (APAGA os dados locais)
npm run migrations:push -- --target preview      # dry-run: lista o que será aplicado
npm run migrations:push -- --target preview --apply
# teste o deploy de Preview da branch; no merge, o deploy.yml aplica em Produção
```

A Preview é aplicada à mão porque o banco de Preview é um só para todas as branches: automatizar
levaria a migration de uma branch em andamento à Preview de todas as outras.

## 3. Regras

- **Nunca editar** uma migration já aplicada em Preview ou Produção: o CLI compara só a versão, e a
  mudança nunca chegaria aos bancos remotos. Crie uma nova. Enquanto ela não saiu da sua máquina, dá
  para corrigir o SQL e rodar `npm run infra:reset`.
- **Não existe `down`.** O CLI executaria uma seção `-- Down Migration` como SQL comum. Para desfazer,
  escreva uma migration nova que reverte.
- **Compatível com o código no ar.** No deploy, a migration roda minutos antes do código novo:
  adicione antes de remover, e só remova uma coluna depois que nenhum código a usa.
- **Guard de `auth.users`.** Tudo que referencia `auth.users` vai dentro de
  `IF to_regclass('auth.users') IS NOT NULL`, porque o pg-mem e o Postgres puro não têm essa tabela.
- **Tabela nova:** `REVOKE ALL ... FROM anon` e `GRANT` explícito para `authenticated` na própria
  migration. O padrão do schema `public` no Supabase dá tudo ao `anon`.
- **plpgsql novo:** o `tests/integration/db.js` monta o schema do pg-mem lendo os `.sql` e descartando
  RLS, políticas, `GRANT`s, triggers e funções; ele falha se encontrar outro bloco plpgsql. Uma
  migration com plpgsql diferente exige adaptar o `db.js`.

## 4. Rede

As conexões remotas usam a porta 5432 do _Session pooler_ do Supabase. A rede da UFRN bloqueia essa
porta: rode os comandos remotos de outra rede. A conexão direta `db.<ref>.supabase.co` é só IPv6 no
plano gratuito; use o pooler.
