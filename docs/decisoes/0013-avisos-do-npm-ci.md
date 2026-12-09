# 13. Avisos transitivos do `npm ci` não são mascarados

**Decisão.** Sem `overrides` e sem `legacy-peer-deps` para calar avisos do `npm ci` que vêm de
dependências transitivas.

**Por que.** Os avisos de 2026-11 eram de três tipos, e nenhum era defeito do projeto:

- **`ERESOLVE` do Babel:** um plugin que chega pelo Jest declara peer do Babel 7, e o projeto usa o 8. O npm instala as duas versões, cada uma onde é pedida, e os testes passam. Forçar a 7 por
  `overrides` mexeria na transpilação dos testes para silenciar log.
- **`deprecated` em pacotes transitivos** (`inflight`, versões antigas de `glob`): nenhum está no
  `package.json`; é o estado normal da árvore do Jest.
- **`deprecated` no ESLint 9:** é a [entrada 1](0001-eslint-9.md).

**Alternativa rejeitada.** `overrides`, que troca um aviso por risco de regressão; e
`legacy-peer-deps`, que torna qualquer incompatibilidade futura silenciosa.

**Reavaliar quando.** Um aviso vier de dependência direta, ou o `npm ci` deixar de terminar com
código 0. Critério: a suíte verde, não o log limpo.
