# CI e deploy

O GitHub Actions verifica; a Vercel constrói e serve. Nenhum código chega à Produção sem passar pela
CI completa e por uma aprovação humana.

## 1. Integração contínua

Os workflows ficam em `.github/workflows/`; o que cada job roda está no próprio YAML.

| Workflow       | Quando roda                                                  | Para que serve                                                                   |
| :------------- | :----------------------------------------------------------- | :------------------------------------------------------------------------------- |
| `lint.yml`     | PR e chamado pelo `deploy.yml`                               | ESLint, Prettier e `check-agents`                                                |
| `test.yml`     | PR e chamado pelo `deploy.yml`                               | Unidade, pg-mem e regressão; `npm audit`; RLS e E2E no Supabase local            |
| `sonar.yml`    | PR e chamado pelo `deploy.yml`                               | Cobertura e Quality Gate do SonarQube ([sonarqube.md](../decisoes/sonarqube.md)) |
| `mutation.yml` | PR que toca services, testes de unidade ou o Stryker; manual | Testes de mutação ([mutacao.md](../testes/mutacao.md))                           |
| `codeql.yml`   | push na `main`, PR e semanal                                 | Análise de segurança do código                                                   |
| `deploy.yml`   | push na `main` e manual                                      | Produção (§2)                                                                    |
| `release.yml`  | push na `main`                                               | release-please: `CHANGELOG.md`, tag e GitHub Release                             |

Os workflows de verificação não rodam no push da `main` porque o `deploy.yml` já os chama no mesmo
commit; rodar nos dois dobraria a execução. O Dependabot (`.github/dependabot.yml`) abre os PRs de
atualização de dependências.

### Proteção da `main`

- PR obrigatório, sem aprovação mínima (quem revisa é a CI). Vale também para administradores, sem
  force push nem exclusão.
- Checks obrigatórios: `lint`, `test`, `audit`, `rls + e2e` e `sonar`. O `mutation` fica de fora
  porque só roda em parte dos PRs; obrigatório, travaria os outros esperando um check que nunca vem.
- A branch não precisa estar atualizada com a `main` para o merge (evita rebase em todo PR do
  release-please): o commit resultante passa pela CI completa de novo no `deploy.yml`.
- **SonarQube fora do ar trava todo merge.** Saída de emergência: um administrador desliga
  temporariamente a exigência do check `sonar`, faz o merge, religa e registra o motivo no PR.

## 2. Deploy de produção

O `vercel.json` desliga o deploy automático da `main`; a Produção só recebe código pelo
`deploy.yml`. As Previews das outras branches continuam automáticas na Vercel.

```mermaid
flowchart TB
  subgraph branch ["Na branch"]
    direction LR
    pr["<b>PR</b><br/>Preview automática<br/>na Vercel"]:::step
    checks["<b>checks obrigatórios</b><br/>(proteção da main)"]:::gate
    merge["<b>merge</b><br/>na main"]:::step
    pr --> checks -- verdes --> merge
  end

  subgraph main ["Na main: deploy.yml"]
    direction LR
    ci["<b>CI completa</b><br/>de novo no<br/>commit da main"]:::gate
    approve["<b>aprovação humana</b><br/>environment production,<br/>depois do dry-run"]:::human
    mig["<b>migrations</b><br/>aplicadas"]:::step
    deploy["<b>vercel deploy</b><br/>--prod"]:::step
    smoke["<b>smoke test</b><br/>/health: 200 e<br/>commit igual"]:::gate
    ci -- verde --> approve -- aprovado --> mig -- ok --> deploy --> smoke
  end

  branch --> main

  classDef step fill:#438dd5,color:#fff,stroke:#2e6295
  classDef gate fill:#fff,color:#1f2328,stroke:#438dd5
  classDef human fill:#fff3cd,color:#1f2328,stroke:#b08800
  style branch fill:none,stroke:#999,stroke-dasharray:5 5
  style main fill:none,stroke:#999,stroke-dasharray:5 5
```

Caixas brancas são verificações automáticas; a amarela é a decisão humana. **Qualquer etapa que falha
para o pipeline ali**, e nada depois dela acontece. A exceção é o smoke test, que roda depois do
deploy: a falha dele deixa o pipeline vermelho e a decisão de voltar é humana (§3).

1. **CI completa:** `lint.yml`, `test.yml` e `sonar.yml` no commit da `main`. Qualquer falha impede o
   deploy.
2. **`production`:** espera a **aprovação** de um revisor do environment `production` do GitHub.
   Aprovado, roda `supabase db push --dry-run` (lista no log o que vai ser aplicado), aplica as
   migrations e só então faz `vercel deploy --prod` com o `APP_COMMIT_SHA`. Se a migration falhar, o
   deploy não acontece.
3. **`smoke-test`:** chama o `/health` de produção algumas vezes e só passa com HTTP 200 **e** o
   `commit` igual ao publicado.

A aprovação é a decisão humana de aplicar migration em produção: ninguém aplica sem alguém olhar o
dry-run.

### Configuração (uma vez por repositório)

1. GitHub → _Settings → Environments_ → `production`, com _Required reviewers_ e só a branch `main`.
2. Secrets **do environment** (não do repositório, para só esse job enxergar):

   | Secret                 | Valor                                                                |
   | :--------------------- | :------------------------------------------------------------------- |
   | `SUPABASE_PROD_DB_URL` | A mesma `DATABASE_URL` do `.env.production.remote` (Session pooler)  |
   | `VERCEL_TOKEN`         | Vercel → _Account Settings → Tokens_, escopo do time do projeto      |
   | `VERCEL_ORG_ID`        | `orgId` gravado em `.vercel/` pelo `npx vercel link`                 |
   | `VERCEL_PROJECT_ID`    | id do projeto no mesmo arquivo, ou em _Settings → General_ na Vercel |

O `npx vercel link` também grava um `VERCEL_OIDC_TOKEN` no `.env.local` e acrescenta `.env*` ao
`.gitignore`. Remova os dois: a linha do `.gitignore` anula as exceções `!.env.*.example`.

## 3. Quando o smoke test falha

**Nada é desfeito sozinho.** As migrations já foram aplicadas, e voltar o código por reflexo deixaria
a versão antiga sobre o schema novo. Antes de voltar:

1. Ler o corpo no log: `checks.database` ou `checks.auth` em `"fail"` aponta o Supabase; HTTP 200 com
   commit diferente aponta o domínio ainda na versão antiga (passo 4).
2. Conferir se a versão anterior funciona com o schema atual.
3. Voltar, se for o caso: Vercel → _Deployments_ → deploy anterior → _Instant Rollback_. Corrigir na
   `main` por PR, como qualquer mudança.
4. **Depois de um rollback, a Vercel para de mover o domínio para os deploys novos.** O próximo
   `deploy.yml` publica, mas o domínio continua na versão antiga e o smoke test falha pelo commit
   diferente. Para voltar ao normal, promover o deploy corrigido (_Deployments_ → _Promote_) e rodar
   de novo só o job `smoke-test`.
