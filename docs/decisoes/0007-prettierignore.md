# 7. `.prettierignore` não é `.gitignore`

**Decisão.** Os dois arquivos existem, com papéis distintos.

**Por que.** `.gitignore` responde "isto não entra no commit"; `.prettierignore`, "isto não é
formatado". Um arquivo pode ser versionado e não formatado: o `package-lock.json` é commitado, mas o
npm o regenera, e formatá-lo seria uma disputa eterna. Arquivos que outra ferramenta reescreve
(`CHANGELOG.md` e o manifesto do release-please) entram pelo mesmo motivo.

**Alternativa rejeitada.** Depender do `.gitignore`.

**Reavaliar quando.** Nunca. A lista cresce conforme entram ferramentas que geram arquivos.
