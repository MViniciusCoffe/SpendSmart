# 15. Regra de conteúdo não vira regra de ferramenta

**Decisão.** Não há linter de Markdown. As regras de conteúdo dos documentos são aplicadas por
revisão; o Prettier cuida só da formatação.

**Por que.** As regras que importam (não afirmar sem dizer como foi verificado, não registrar dado
que muda sozinho, ver [`docs/README.md`](../README.md)) são julgamento de conteúdo. O `markdownlint`
verifica a mecânica do Markdown, que o Prettier já normaliza.

**Alternativa rejeitada.** `markdownlint`: uma dependência a mais que não verifica a regra que
importa.

**Reavaliar quando.** A revisão de documentos virar trabalho repetitivo o bastante para justificar
uma ferramenta.
