# Documentação

Cada assunto tem um único documento. Quando dois documentos precisam do mesmo fato, um aponta para o
outro em vez de copiar.

**O que não entra nos documentos:** o que já tem fonte própria e muda sozinho. Contagem de testes (o
Jest e o Playwright mostram), versões de dependência (`package.json`), lista de migrations
(`supabase/migrations/`), lista de issues (GitHub) e o conteúdo de arquivos de configuração (o próprio
arquivo). O documento explica o porquê e aponta onde está o dado.

| Pasta                                  | Documento                                                      | Assunto                                                                 |
| :------------------------------------- | :------------------------------------------------------------- | :---------------------------------------------------------------------- |
| [`produto/`](produto/)                 | [visao.md](produto/visao.md)                                   | Problema, escopo, requisitos funcionais (RF) e não funcionais (RNF)     |
|                                        | [user-stories.md](produto/user-stories.md)                     | US-001 a US-016 com critérios de aceitação e Gherkin                    |
| [`arquitetura/`](arquitetura/)         | [arquitetura.md](arquitetura/arquitetura.md)                   | Visão geral, estrutura de `src/` e a decisão de arquitetura             |
|                                        | [convencoes-de-codigo.md](arquitetura/convencoes-de-codigo.md) | Regras que não se negociam, services, páginas, CSP, rotas, commits      |
|                                        | [banco-de-dados.md](arquitetura/banco-de-dados.md)             | Tabelas, FKs, exclusão, RLS e privilégios                               |
| [`desenvolvimento/`](desenvolvimento/) | [como-rodar.md](desenvolvimento/como-rodar.md)                 | Instalação, Supabase local, testes e problemas comuns                   |
|                                        | [ambientes.md](desenvolvimento/ambientes.md)                   | Local, CI, Preview e Produção; variáveis e arquivos `.env`              |
|                                        | [migrations.md](desenvolvimento/migrations.md)                 | Como criar, testar e aplicar uma mudança de schema                      |
|                                        | [deploy.md](desenvolvimento/deploy.md)                         | CI, proteção da `main`, deploy de produção e smoke test                 |
| [`testes/`](testes/)                   | [estrategia.md](testes/estrategia.md)                          | Níveis de teste, regras de cada um, casos de integração e matriz por US |
|                                        | [carga.md](testes/carga.md)                                    | k6: checagens de saúde e limite de requisições do `/api/status`         |
|                                        | [mutacao.md](testes/mutacao.md)                                | Estudo de mutação com o Stryker e os mutantes aceitos                   |
| [`decisoes/`](decisoes/)               | [README.md](decisoes/README.md)                                | Uma decisão por arquivo, com o motivo de cada uma                       |
|                                        | [sonarqube.md](decisoes/sonarqube.md)                          | Por que a análise estática é configurada como é                         |
| [`disciplina/`](disciplina/README.md)  | —                                                              | Entregas da disciplina, congeladas                                      |
