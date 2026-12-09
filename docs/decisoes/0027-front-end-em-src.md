# 27. Todo o código da aplicação em `src/`

**Decisão.** Páginas em `src/app/` (App Router), componentes em `src/components/`, services em
`src/services/`, cliente Supabase e utilitários em `src/lib/`. Estrutura em
[arquitetura.md](../arquitetura/arquitetura.md).

**Por que.** Um lugar só para código de aplicação, e os aliases `@/...` do `jsconfig.json` já
apontavam para `src/`.

**O que a mudança quebrou em silêncio**, e vale conferir em toda mudança de pasta:

- **O `sonar.sources`** apontava para a pasta antiga. O Sonar só roda em PR e na `main`, então a falha
  só apareceria no PR seguinte. Conferir: `grep "^SF:" coverage/lcov.info` lista os caminhos novos.
- **Variáveis CSS** definidas numa pasta que nunca era importada. Variável CSS indefinida não dá
  erro, a propriedade só é ignorada. Conferir: todo `var(--x)` usado tem definição (exceto as
  setadas em runtime via `style`).

**Alternativa rejeitada.** `services/` na raiz com o front-end em `src/`: dois lugares para código
de aplicação.

**Reavaliar quando.** O projeto deixar de ser um monolito (um backend separado, por exemplo): aí a
raiz passa a ter mais de uma aplicação.
