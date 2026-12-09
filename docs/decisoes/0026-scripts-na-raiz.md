# 26. Scripts de tooling em `scripts/`, na raiz

**Decisão.** Todo script executado pelo `npm run` fica em `scripts/`. Não existe `infra/scripts/`.

**Por que.** `infra/` é infraestrutura declarativa; `scripts/` é tooling imperativo do projeto, que
é a convenção do ecossistema Node.js.

**Reavaliar quando.** Surgir script puramente de infraestrutura (backup, rotação de chave): ele vai
para `scripts/infra/`, não para `infra/scripts/`.
