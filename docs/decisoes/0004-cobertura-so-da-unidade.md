# 4. `test:coverage` mede só a unidade

**Decisão.** `test:coverage` roda `jest --coverage tests/unit`, e `collectCoverageFrom` limita o
relatório a `src/services/`.

**Por que.** O relatório LCOV alimenta o SonarQube. Medir só a unidade mantém a análise rápida e
independente de Docker. Migration não é JavaScript, então rodar a integração não mudaria o número.

`collectCoverageFrom` fica no nível global do `jest.config.js`: dentro de um project o Jest o ignora,
porque opções de cobertura são globais numa config com `projects`. Até 2026-11-05 ele estava no
lugar errado, o relatório listava até helpers de teste, e o total aparecia inflado.

**Alternativa rejeitada.** Medir tudo, o que tornaria o artefato de cobertura dependente do job de
integração.

**Reavaliar quando.** Houver código JavaScript exercitado apenas por teste de integração.
