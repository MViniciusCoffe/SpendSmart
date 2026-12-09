# 7. `.prettierignore` para o que é versionado mas não é formatado

**Decisão.** Além do `.gitignore`, existe um `.prettierignore` com os arquivos que entram no commit
mas não devem ser formatados.

**Por que.** O Prettier 3 já lê o `.gitignore` e o `.prettierignore` (padrão do `--ignore-path`), então
o que não é versionado já fica de fora sozinho. O `.prettierignore` serve para o caso contrário:
arquivo versionado que outra ferramenta reescreve. O `package-lock.json` é regenerado pelo npm, e o
`CHANGELOG.md` e o manifesto, pelo release-please. Formatar qualquer um deles é uma disputa sem fim
com a ferramenta dona do arquivo.

**Alternativa rejeitada.** Formatar esses arquivos e reformatar depois de cada `npm install` ou
release.

**Reavaliar quando.** O Prettier deixar de ler o `.gitignore` por padrão: aí o `.prettierignore`
volta a precisar repetir `node_modules`, `.next` e `coverage`. Entrou ferramenta que gera arquivo
versionado? O arquivo vai para a lista.
