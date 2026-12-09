# 31. Smoke test pós-deploy no `/health`, conferindo o commit publicado

**Decisão (2026-11-18).** Depois do deploy de produção, o job `smoke-test` do `deploy.yml` chama o
`/health` do domínio de produção e só passa com `200` **e** com o campo `commit` igual ao commit que
o pipeline acabou de publicar. O `/health` (`src/app/health/route.js`) é a checagem de prontidão:
banco e Auth no ar, ou `503`.

**Por que uma rota nova.**

- `/api/health` é a checagem de vida: responde `200` enquanto o processo estiver no ar, sem tocar no
  banco. Com o Supabase fora, continuaria verde. Fica assim de propósito, para monitores de
  disponibilidade.
- `/api/status` checa o banco, mas responde `200` mesmo com tudo `critical` e fica em cache na CDN
  (#103): o smoke test veria uma resposta antiga ou um `200` falso.

O `/health` responde pelo código HTTP, sem cache, e conta o Auth como parte do "no ar": sem login,
para o usuário o sistema não funciona.

**Por que conferir o commit.** Um `200` só prova que _alguma_ versão está saudável na URL. Há casos
em que o deploy termina com sucesso e o domínio continua na versão anterior: depois de um Instant
Rollback (a Vercel para de mover o domínio até alguém promover um deploy), num promote manual durante
o deploy, ou com Rolling Releases. Sem a comparação, o pipeline ficaria verde dizendo "publicado e
verificado" com os usuários no código antigo, e uma correção de segurança pareceria no ar sem estar.

**Como.** O `deploy.yml` passa `APP_COMMIT_SHA` ao `vercel deploy`, só para aquele deploy. O
`/health` devolve esse valor, senão `VERCEL_GIT_COMMIT_SHA` (Previews), senão `null`. O hash não é
segredo: o repositório é público.

**Detalhes.**

- **URL pública**, a que o usuário abre. A URL única do deploy fica atrás da proteção da Vercel.
- **Algumas tentativas espaçadas** (valores no `deploy.yml`), porque o primeiro acesso depois do
  deploy pode pegar cold start. Commit diferente conta como falha e é tentado de novo.
- **Job separado**, que aparece como etapa própria e pode ser rodado de novo sem publicar outra vez.
- **Sem rollback automático.** As migrations já foram aplicadas antes do deploy; voltar o código por
  reflexo deixaria a versão antiga sobre o schema novo. A volta é decisão humana
  ([deploy.md](../desenvolvimento/deploy.md#3-quando-o-smoke-test-falha)).

**Alternativas rejeitadas.** Comparar o `version`, que só muda a cada release. Só um `200` no
`/api/health`, que passaria com o banco fora e com a versão antiga.

**Reavaliar quando.** O deploy passar a ser gradual (Rolling Releases ou canário): aí o smoke test
precisa conferir a fatia nova do tráfego.
