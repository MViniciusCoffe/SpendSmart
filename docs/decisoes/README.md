# Decisões

Uma decisão por arquivo, com o motivo, a alternativa rejeitada e quando rever. Quem chega depois não
precisa redescobrir por tentativa e erro por que o projeto está configurado assim.

**Os números são estáveis:** código e documentos citam "decisão 31". Uma decisão nova recebe o
próximo número. Uma decisão substituída perde o arquivo e fica nesta lista, apontando para a que a
substituiu; o texto original está na tag
[`disciplina-2026`](https://github.com/MViniciusCoffe/SpendSmart/blob/disciplina-2026/docs/tooling-decisions.md).

**O que não entra:** versões de dependência, contagens e cópias de configuração, pelo mesmo motivo do
[índice de `docs/`](../README.md). A decisão diz "fixado sem `^`", não qual versão.

## Ferramentas e testes

| Nº  | Decisão                                                                                                                 |
| :-- | :---------------------------------------------------------------------------------------------------------------------- |
| 1   | [ESLint 9, e não ESLint 10](0001-eslint-9.md)                                                                           |
| 2   | [O Babel fica restrito ao Jest](0002-babel-so-no-jest.md)                                                               |
| 3   | [`npm test` não sobe Docker](0003-npm-test-sem-docker.md)                                                               |
| 4   | [`test:coverage` mede só a unidade](0004-cobertura-so-da-unidade.md)                                                    |
| 5   | [Sem `coverageThreshold`](0005-sem-coverage-threshold.md)                                                               |
| 6   | [Prettier com `endOfLine: "lf"`](0006-prettier-lf.md)                                                                   |
| 7   | [`.prettierignore` não é `.gitignore`](0007-prettierignore.md)                                                          |
| 8   | [Commitlint no `commit-msg`, lint-staged no `pre-commit`](0008-hooks-do-husky.md)                                       |
| 9   | [Regras rebaixadas para aviso (revertida)](0009-regras-rebaixadas-para-aviso.md)                                        |
| 10  | [Nenhum arquivo de `services/` sai da cobertura](0010-authservices-na-cobertura.md)                                     |
| 11  | [`cz` escreve a mensagem, `commitlint` valida](0011-cz-e-commitlint.md)                                                 |
| 12  | [Node 24 no CI, e `engines` no `package.json`](0012-node-24-e-engines.md)                                               |
| 13  | [Avisos transitivos do `npm ci` não são mascarados](0013-avisos-do-npm-ci.md)                                           |
| 15  | [Regra de conteúdo não vira regra de ferramenta](0015-sem-linter-de-markdown.md)                                        |
| 16  | [Conventional Commit com descrição em português](0016-conventional-commit-em-portugues.md)                              |
| 17  | [Todo `jest.mock` usa factory](0017-jest-mock-com-factory.md)                                                           |
| 18  | [Gherkin e Cucumber ficam de fora dos testes](0018-sem-cucumber.md)                                                     |
| 19  | SonarQube mede só `src/services/`, com os testes antes do scan: em [sonarqube.md](sonarqube.md#2-escopo-só-srcservices) |
| 20  | [Versões das actions do Sonar e do checkout](0020-versoes-das-actions-do-sonar.md)                                      |
| 23  | [Um script de teste por nível](0023-testes-por-escopo.md)                                                               |
| 26  | [Scripts de tooling em `scripts/`, na raiz](0026-scripts-na-raiz.md)                                                    |
| 30  | [Playwright para os testes de sistema](0030-playwright.md)                                                              |
| 32  | [`jest-environment-jsdom` para a regressão do `AuthContext`](0032-jsdom-na-regressao.md)                                |

## Ambientes, CI e deploy

| Nº  | Decisão                                                                           |
| :-- | :-------------------------------------------------------------------------------- |
| 21  | [Supabase CLI como ambiente local padrão](0021-supabase-cli-local.md)             |
| 28  | [Ambientes separados e Supabase CLI para migrations](0028-ambientes-separados.md) |
| 29  | [Automação no GitHub](0029-automacao-no-github.md)                                |
| 31  | [Smoke test pós-deploy no `/health`](0031-smoke-test-no-health.md)                |

## Código

| Nº  | Decisão                                                                       |
| :-- | :---------------------------------------------------------------------------- |
| 27  | [Todo o código da aplicação em `src/`](0027-front-end-em-src.md)              |
| 33  | [Utilitários compartilhados em `src/services/utils/`](0033-services-utils.md) |

## Substituídas

| Nº  | Era                                                 | Substituída por                   |
| :-- | :-------------------------------------------------- | :-------------------------------- |
| 14  | A Vercel faz o deploy, o GitHub Actions só verifica | [29](0029-automacao-no-github.md) |
| 22  | Scripts de desenvolvimento reorganizados            | [28](0028-ambientes-separados.md) |
| 24  | `.env.local` como padrão de desenvolvimento         | [28](0028-ambientes-separados.md) |
| 25  | Migrations em SQL para Supabase CLI                 | [28](0028-ambientes-separados.md) |

Fora do log: [sonarqube.md](sonarqube.md) explica a configuração da análise estática.
