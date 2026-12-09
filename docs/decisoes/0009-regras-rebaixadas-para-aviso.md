# 9. `no-alert` e `exhaustive-deps` rebaixadas para aviso (revertida)

**Decisão (revertida em 2026-11-15).** As regras `no-alert` e `react-hooks/exhaustive-deps` ficaram
temporariamente em `warn`, cada uma com comentário apontando a issue que tratava a causa (#13,
trocar `alert` por toast; #67, sessão no `withAuth`).

**Por que rebaixar, e não desligar.** Os avisos eram defeitos conhecidos e rastreados. Em `warn`
eles continuavam na saída; desligada, a regra apagaria o sinal.

**Por que foi revertida.** Com #13 e #67 fechadas, nenhuma das duas regras acusava nada, e o
bloco saiu do `eslint.config.js`. Manter o `warn` deixaria passar em silêncio um `alert` novo ou uma
dependência esquecida num `useEffect`.

**Alternativa rejeitada.** `eslint --quiet`, que esconderia os avisos.

**Regra que fica.** Rebaixar uma regra só com issue aberta para a causa, e voltar a `error` quando
ela fechar.
