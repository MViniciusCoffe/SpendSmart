# 28. Ambientes separados e Supabase CLI como única ferramenta de migration

**Decisão (2026-11-04).** Três bancos (Supabase local, projeto de Preview, projeto de Produção), e o
Supabase CLI aplicando as migrations `.sql` em todos eles por `scripts/db-migrations.js`. Substitui
as entradas 22, 24 e 25. Como usar: [ambientes.md](../desenvolvimento/ambientes.md) e
[migrations.md](../desenvolvimento/migrations.md).

**Por que.** Três defeitos verificados no fluxo anterior (`node-pg-migrate` com `.env.development`):

- **O fluxo de migration não aplicava nada.** Cada migration existia em `.js` e em `.sql` na mesma
  pasta, e o `node-pg-migrate` executa os dois: o `.js` criava as tabelas e o `.sql` falhava com
  `relation already exists`, desfazendo tudo. A entrada 25 dizia o contrário e estava errada.
- **O alvo dependia de um arquivo.** Todos os scripts de migration, inclusive o `down`, liam o mesmo
  `.env.development`: apontado para o remoto, tudo atingia produção; apontado para o Docker, nada
  atingia o remoto. Não havia caminho seguro e correto ao mesmo tempo.
- **Um único projeto Supabase servia desenvolvimento, Preview e Produção** (#20), com a chave de
  serviço no escopo de Preview da Vercel: qualquer branch do repositório público gerava um endpoint
  com acesso de serviço ao banco real.

**Por que o Supabase CLI.** Ele já aplicava as migrations no ambiente local e aceita `--db-url` para
qualquer Postgres, com o histórico na mesma tabela em todos os ambientes. Manter o `node-pg-migrate`
seria uma segunda ferramenta executando os mesmos arquivos.

**O que se perde.** O `down`. Desfazer uma mudança passa a ser uma migration nova.

**Salvaguardas.** `--target` obrigatório; `push` é dry-run sem `--apply`; o CLI ainda pede
confirmação; o `scripts/dev.js` recusa iniciar sem `.env.local` ou com `.env.development` presente.

**Alternativas rejeitadas.** Manter o `node-pg-migrate` com um `.env` separado para o remoto: não
resolvia a duplicação `.js`/`.sql` e manteria duas tabelas de histórico. `supabase link` com
`--linked`: exige `supabase login` de cada pessoa que aplica migration.

**Reavaliar quando.** O Supabase CLI suportar migration reversível, ou o projeto precisar de outro
ambiente remoto (basta um novo `--target`).
