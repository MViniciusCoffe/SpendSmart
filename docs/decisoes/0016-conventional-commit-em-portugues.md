# 16. Conventional Commit com descrição em português

**Decisão.** O `commitlint.config.js` estende só o `@commitlint/config-conventional`. O tipo fica em
inglês e a descrição em português: `docs: reescreve a documentação`.

**Por que.** Os tipos (`feat`, `fix`, `docs`...) são o vocabulário do padrão, que o commitlint, o
`cz` e o release-please entendem. A língua da descrição é livre.

**Alternativa rejeitada.** Traduzir os tipos: nenhuma ferramenta conheceria os nomes.

**Reavaliar quando.** Entrar no projeto quem não lê português: aí a descrição passa para inglês, e
os tipos continuam os mesmos.
