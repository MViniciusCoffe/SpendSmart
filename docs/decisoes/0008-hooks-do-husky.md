# 8. Commitlint no `commit-msg`, lint-staged no `pre-commit`

**Decisão.** Dois hooks do Husky: `pre-commit` roda o `lint-staged`, `commit-msg` roda o
`commitlint`.

**Por que.** O `pre-commit` dispara antes de o Git montar a mensagem, então não há arquivo para o
commitlint ler. Trocar os dois não dá erro visível: o commitlint recebe caminho vazio e não valida
nada, e o lint-staged recebe o arquivo de mensagem e não formata nada. Os dois hooks passam a não
fazer nada, sem avisar.

**Alternativa rejeitada.** Commitlint no `pre-commit`, que foi a ideia inicial.

**Reavaliar quando.** Nunca. É a ordem que o Git define.
