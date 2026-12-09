# 11. `cz` escreve a mensagem, `commitlint` valida

**Decisão.** `commitizen` com `cz-conventional-changelog`, por `npm run commit`. O `commit-msg`
continua com o commitlint.

**Por que.** São papéis complementares. O `cz` pergunta tipo, escopo e descrição e monta a mensagem,
o que tira o atrito de lembrar a convenção. O commitlint valida o que o `cz` não cobre: mensagem
escrita a mão, `--amend` e merge.

**Alternativa rejeitada.** Só o commitlint, que recusa a mensagem mas não ajuda a escrevê-la.

**Reavaliar quando.** Ninguém mais usar o `npm run commit`: o `cz` vira dependência sem uso, e o
commitlint sozinho basta.
