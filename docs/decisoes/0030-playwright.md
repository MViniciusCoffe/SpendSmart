# 30. Playwright para os testes de sistema, com `@axe-core/playwright`

**Decisão (2026-11-07).** `@playwright/test` e `@axe-core/playwright`, com versão exata no
`package.json` (sem `^`). A comparação com Selenium e Cypress está no
[relatório da P3](../disciplina/p3/relatorio-testes-sistema-ia.md).

- **Specs em `tests/e2e/*.spec.js`**, fora do Jest: os projects do Jest procuram `*.test.js`, e os
  dois runners não se enxergam.
- **Contra o build de produção**, não o `next dev`: no dev, o Fast Refresh recarregava a página em
  laço e a auditoria não terminava. Porta própria, para não colidir com o `npm run dev`. Custo: um
  build por execução local.
- **No mesmo job do RLS** no CI, reaproveitando a subida do Supabase local.
- **Acessibilidade como teste:** `a11y-audit.spec.js` falha com violação WCAG A/AA e, numa segunda
  análise, com `heading-order`.

**Reavaliar quando.** A suíte crescer a ponto de valer paralelizar, ou o projeto precisar de Firefox
e WebKit (basta outro `project` no config).
