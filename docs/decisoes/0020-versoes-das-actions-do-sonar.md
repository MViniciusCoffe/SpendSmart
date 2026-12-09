# 20. `sonarqube-scan-action@v7`, `checkout@v5`, e o host como secret

**Decisão.** `sonarqube-scan-action@v7` e `actions/checkout@v5`, com o Dependabot ignorando o major
das duas, e `SONAR_HOST_URL` lido de `secrets.`.

**Por que a `v7` da ação do Sonar.** A `v6` foi reescrita de Bash para JavaScript e passou a
interpretar `args` de outro jeito, o que quebra workflow que passa argumentos. A documentação da
série do SonarQube que o LABENS roda usa a `v7`.

**Por que `checkout@v5`.** A `v6` move as credenciais para `$RUNNER_TEMP` e exige runner mais novo,
sem ganho para jobs Ubuntu que não fazem `git push`. Subir sem motivo é dependência nova sem
justificativa.

**Por que `secrets.` para o host.** O template da SonarSource usa `vars.SONAR_HOST_URL`. Aqui o host
foi gravado como secret, e com `vars.` ele seria string vazia: o scanner falha com erro de URL que
não aponta a causa.

**Alternativa rejeitada.** Regravar o host como variável para seguir o template ao pé da letra:
passo a mais sem mudança no resultado.

**Reavaliar quando.** O LABENS mudar de série, ou o workflow passar a usar `args`: conferir a
sintaxe da versão vigente da ação.
