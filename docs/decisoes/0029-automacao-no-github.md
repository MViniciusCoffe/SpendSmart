# 29. Automação no GitHub: auditoria, Dependabot, CodeQL, deploy com aprovação e release-please

**Decisão (2026-11-06, #48 a #53).** Como cada peça funciona está em
[deploy.md](../desenvolvimento/deploy.md); aqui ficam os motivos.

- **Regressão e `check:agents` no CI.** Um commit com o teste mas sem a correção passou despercebido
  em 2026-11-06 porque a regressão não rodava no CI.
- **`npm audit` bloqueia só as dependências de produção** (`--omit=dev --audit-level=high`). Em
  2026-11-17 um aviso _high_ sem correção publicada, num pacote que só chega por ferramentas de
  desenvolvimento, deixou todo PR vermelho. Ferramenta de desenvolvimento não vai para o navegador
  nem para a Vercel. Um segundo passo roda a auditoria completa sem bloquear, para o aviso continuar
  no log. Rejeitados: lista de exceções (`audit-ci`, dependência a mais) e esperar a correção (CI
  parado sem prazo).
- **Dependabot** semanal, minor e patch agrupados, produção separada de desenvolvimento. Ignora os
  majors que têm motivo registrado: [ESLint](0001-eslint-9.md) e
  [actions do Sonar e checkout](0020-versoes-das-actions-do-sonar.md).
- **CodeQL em workflow próprio**, não no _default setup_: a configuração fica versionada e revisável.
- **Deploy de produção pelo `deploy.yml`, com aprovação humana** pelo environment `production`, e o
  deploy automático da Vercel desligado na `main` (`vercel.json`). A migration roda antes do código
  novo. Rejeitados: o deploy automático da Vercel em paralelo (corrida entre migration e código) e
  aplicar migration sem aprovação. Substitui a entrada 14.
- **release-please, e não `semantic-release`** (#53): é uma Action, sem dependência npm, e abre um PR
  de release revisável em vez de publicar a cada push.

**Ajustes depois do primeiro uso (2026-11-07).**

- **O Sonar é pulado nos PRs do Dependabot.** Esses runs não recebem os secrets do repositório.
  Copiar o token para os secrets do Dependabot entregaria a credencial a runs disparados por código
  de terceiros, e atualização de dependência não muda `src/services/`.
- **`test.yml` e `lint.yml` rodam no `push` só da `main`**; nas outras branches, pelo PR. Antes cada
  PR rodava tudo duas vezes. Efeito colateral: branch sem PR não roda CI.
- **A faixa de portas efêmeras é afastada antes do `supabase start`.** As portas do Supabase local
  caem dentro da faixa efêmera do Linux, e uma conexão de saída do runner às vezes ocupava uma delas.
  Se voltar a falhar, a próxima medida é repetir o `supabase start` uma vez.

**Limite conhecido.** PR aberto com o `GITHUB_TOKEN` (o do release-please) não dispara outros
workflows: o CI do PR de release só roda com _Re-run_ manual.

**Reavaliar quando.** O projeto tiver mais de um aprovador disponível para o environment, ou as
ferramentas de desenvolvimento deixarem de ter aviso _high_ em aberto (aí a auditoria completa pode
voltar a bloquear).
