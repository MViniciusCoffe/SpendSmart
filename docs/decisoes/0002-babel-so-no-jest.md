# 2. O Babel fica restrito ao Jest

**Decisão.** A configuração do Babel fica em `jest.babel.config.js`, referenciada pelo `transform`
de cada project do `jest.config.js`. Não existe `babel.config.js` nem `.babelrc` na raiz. Os aliases
`@/...` dos testes ficam no `moduleNameMapper`.

**Por que.** O Next.js detecta `babel.config.*` e `.babelrc*` na raiz e passa a usar Babel no lugar
do SWC em todo o `next dev` e `next build`, mesmo para quem nunca roda um teste. Com um nome que o
Next não procura, só o Jest lê o arquivo.

Isso já regrediu uma vez: na refatoração do front-end um `babel.config.js` voltou à raiz, e o
`next build` passou a imprimir `Using external babel configuration`. Renomeado o arquivo, a
compilação caiu de 9,8 s para 3,3 s (2026-11).

**Alternativa rejeitada.** `babel.config.js` na raiz, que é o que a documentação do Jest sugere.

**Reavaliar quando.** O projeto deixar de usar o SWC do Next.js.
