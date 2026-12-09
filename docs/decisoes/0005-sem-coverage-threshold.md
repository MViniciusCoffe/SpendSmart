# 5. Sem `coverageThreshold`

**Decisão.** Não há piso de cobertura no `jest.config.js`.

**Por que.** No começo, um piso que reprovasse o build no primeiro dia entregaria um CI vermelho, que
acaba desligado; a cobertura foi medida antes de ter piso. Hoje o piso que vale é o do Quality Gate
do SonarQube, que já bloqueia o merge ([sonarqube.md](sonarqube.md#4-workflow)). Um segundo piso no
Jest seria a mesma regra em dois lugares, com dois números para manter iguais.

**Alternativa rejeitada.** Um piso arbitrário no Jest, tipo 80%.

**Reavaliar quando.** O projeto deixar de usar o Quality Gate.
