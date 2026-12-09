# 21. Supabase CLI como ambiente local padrão

**Decisão.** `supabase start` é o ambiente local padrão, em vez de Docker Compose manual ou de um
banco remoto.

**Por que.** Um comando entrega Postgres, Auth, Studio e RLS reais, com o `supabase/config.toml`
versionado garantindo o mesmo ambiente em toda máquina. As credenciais são geradas localmente e não
vão para o repositório. Com RLS real, dá para testar o isolamento entre contas
([estratégia de testes](../testes/estrategia.md)).

**Alternativas rejeitadas.** O `infra/compose.yaml` com Postgres puro: sem Auth e sem RLS, fica só
como apoio. Um banco remoto compartilhado para desenvolvimento: cada `dev` mexeria em dados reais
([entrada 28](0028-ambientes-separados.md)).

**Reavaliar quando.** O Supabase CLI quebrar compatibilidade no `config.toml` ou no formato de
migration.
