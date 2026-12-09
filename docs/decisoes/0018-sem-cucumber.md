# 18. Gherkin e Cucumber ficam de fora dos testes

**Decisão.** Os testes são Jest e Playwright direto. Não há `.feature` executável, cucumber-js nem
step definitions. O Gherkin das [user stories](../produto/user-stories.md) é documentação.

**Por que.** O Cucumber não substitui o runner, soma uma camada sobre ele. Cada caso passa a existir
em dois artefatos que precisam concordar: o `.feature` e o step definition, onde a asserção de fato
mora. Se alguém muda um e esquece o outro, o teste passa errado.

O ganho do Gherkin é comunicação com quem não lê código. Sem essa audiência, a
[matriz por user story](../testes/estrategia.md#7-matriz-por-user-story) faz o mesmo papel, mais
barata.

**Alternativa rejeitada.** Gherkin executável em tudo.

**Reavaliar quando.** Houver alguém fora do time de desenvolvimento validando os critérios de
aceitação. Aí escrever os `.feature` a partir dos testes existentes, sem reescrever a unidade.
