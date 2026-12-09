# 1. ESLint 9, e não ESLint 10

**Decisão.** O projeto fica na série 9 do ESLint. O Dependabot ignora o major do `eslint`.

**Por que.** O ESLint 10 foi instalado primeiro e quebrou em qualquer arquivo lintado:

```
TypeError: scopeManager.addGlobals is not a function
```

O `typescript-eslint` que chega pelo `eslint-config-next` não implementa `addGlobals`, que o ESLint
10 passou a exigir. O que atrasa o diagnóstico: o `peerDependencies` do `typescript-eslint` declara
suporte ao 10, então o npm não avisa de conflito. A combinação está declarada como suportada e
quebra em tempo de execução.

O erro também pode passar calado: se o filtro de arquivos não casar com nada, `eslint .` termina com
código 0 sem ter lido um arquivo. Para diagnosticar, rode em um arquivo nomeado.

**Alternativa rejeitada.** Ficar no 10 com uma versão alpha do `typescript-eslint`, ou com
`overrides`. É reinstalar a cada release por um número de versão.

**Reavaliar quando.** O `eslint-config-next` trouxer um `typescript-eslint` estável que funcione com
o ESLint 10. Conferir com `npx eslint <arquivo>` antes de subir, e não pela faixa de
`peerDependencies`.
