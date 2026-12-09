# 32. `jest-environment-jsdom` para a regressão do `AuthContext`, sem Testing Library

**Decisão (2026-11-30).** `jest-environment-jsdom` na mesma versão do Jest, como dependência de
desenvolvimento, usado só por quem pede no docblock (`@jest-environment jsdom`). Hoje é
`tests/regression/authcontext-loading-race.test.js`. Os projects do Jest continuam em `node`.

**Por que.** O teste de aceitação dos use cases achou uma corrida no `AuthContext`: ao abrir uma
rota privada pela URL, uma busca de perfil descartada baixava o `loading` com `user=null`, e o
`withAuth` mandava para o `/login`. Nenhum nível existente pegava o defeito:

- a unidade e a regressão rodam em `node`, sem DOM para o React montar o provider e rodar os efeitos;
- o E2E usa o build de produção ([entrada 30](0030-playwright.md)), onde o Strict Mode não roda os
  efeitos duas vezes e a corrida quase nunca aparece. O E2E passaria com o defeito.

Com o jsdom, o React (`createRoot` e `act`) monta o `AuthProvider` com os services mockados, e o
teste decide a ordem em que as buscas terminam. É o defeito exato, sem depender de tempo.

**Por que sem a Testing Library.** O teste observa o valor do contexto, não a tela: um componente de
sonda registra cada `{ loading, user }` publicado. `createRoot` e `act` bastam.

**Reavaliar quando.** Surgirem testes de componente: aí o jsdom vira o ambiente de um project
próprio, com a Testing Library.
