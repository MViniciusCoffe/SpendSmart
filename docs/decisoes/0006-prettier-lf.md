# 6. Prettier com `endOfLine: "lf"`

**Decisão.** `"endOfLine": "lf"` no `.prettierrc`, e `end_of_line = lf` no `.editorconfig`.

**Por que.** O CI roda em Linux, e o Git no Windows pode converter para CRLF no checkout. Sem a opção
fixada, `prettier --check` passa numa máquina e falha no CI, e nenhum dos dois está errado. O
`.editorconfig` precisa dizer o mesmo: um editor que o respeita gravava CRLF num arquivo que o
Prettier exige em LF, e a divergência voltava antes do commit.

**Alternativa rejeitada.** `"auto"`, que segue o que o editor gravou. É exatamente o comportamento
que produz a divergência.

**Reavaliar quando.** O repositório ganhar um `.gitattributes` que normalize os finais de linha
(`* text=auto eol=lf`): aí o Git garante o LF no checkout, e a opção do Prettier vira redundância.
