# SonarQube

Análise estática de `src/services/` no SonarQube Community Build do LABENS (UFRN), projeto
`spendsmart`: <https://labens.dct.ufrn.br/sonarqube/dashboard?id=spendsmart>. A configuração está em
`sonar-project.properties` e `.github/workflows/sonar.yml`; este documento explica por que ela é
assim.

## 1. Acesso

1. A conta do GitHub precisa ser membro da organização `EngSoft-BSI-Hub`: sem isso, o primeiro login
   não concede o grupo `es2-users` e o scanner é recusado.
2. No servidor, **Log in with GitHub**; no primeiro login a conta entra no `es2-users`.
3. **My Account → Security → Generate Tokens**, com escopo no projeto `spendsmart`. O token aparece
   uma vez só.
4. No GitHub, o token e o host ficam nos secrets do repositório `SONAR_TOKEN` e `SONAR_HOST_URL`.

**Projeto criado como _Local Project_, não importado do GitHub.** A importação exige integração
configurada pelo administrador da instância, e geraria a chave `organizacao_repositorio` em vez de
`spendsmart`. A chave precisa ser única na instância compartilhada: se outra pessoa já tivesse usado
`spendsmart`, o Sonar criaria `spendsmart_1` e a análise subiria num projeto alheio, sem erro visível.
A chave que vale é a do painel (**Administration → General Settings**), e o
`sonar-project.properties` precisa bater com ela.

## 2. Escopo: só `src/services/`

O Sonar mede a cobertura dividindo as linhas cobertas pelo total de linhas de `sonar.sources`. Só
`src/services/` tem teste de unidade com cobertura medida; o front-end é coberto por E2E, que não gera
`lcov`. Com o repositório inteiro no escopo, o painel mostraria uma fração pequena (na época da
decisão, cerca de 14%) que não descreve nem o código nem os testes.

O efeito colateral: duplicação e code smells do front-end não são medidos. Ampliar o escopo é um
commit isolado (acrescentar `src/app` e `src/components` em `sonar.sources`), e a cobertura do projeto
cai para a faixa real.

**Sem `sonar.exclusions`.** Com o escopo em `src/services/`, padrões de exclusão não teriam efeito, e
padrões inertes sugerem uma configuração mais cuidadosa do que a real. O Sonar já respeita o
`.gitignore` (`node_modules/`, `coverage/`).

## 3. Cobertura: os testes rodam antes do scan

O Sonar não executa testes: ele lê o `coverage/lcov.info`. Como `coverage/` está no `.gitignore`, um
workflow que só fizesse checkout e chamasse o scanner teria uma análise **verde com 0% de cobertura**,
o modo de falha mais ingrato possível. Por isso o `sonar.yml` roda `npm ci` e `npm run test:coverage`
no mesmo job, antes do scan: cada relatório corresponde ao código analisado, e um teste quebrado para
o pipeline antes da análise.

No log, `Analysing [.../coverage/lcov.info]` sem `WARN` de "Could not resolve file paths" indica que o
arquivo foi encontrado e os caminhos casaram.

## 4. Workflow

- **Quality Gate bloqueante** (`sonar.qualitygate.wait=true`, espera máxima de 5 min): o scanner espera
  o veredito do servidor e falha o job se o portão reprovar. Sem isso, o job ficava verde com o portão
  vermelho. O `sonar` é check obrigatório da `main` e pré-requisito do deploy. O preço é a dependência
  do LABENS: com o servidor fora, merge e deploy param. Saída de emergência em
  [deploy.md](../desenvolvimento/deploy.md#proteção-da-main).
- **Quando roda:** em todo PR e, na `main`, dentro do `deploy.yml` (`workflow_call` com
  `secrets: inherit`, que repassa só os secrets do repositório, não os do environment `production`).
- **`fetch-depth: 0`:** sem o histórico completo, o Sonar não calcula blame nem o código novo.
- **Versões das actions** (`sonarqube-scan-action@v7`, `checkout@v5`): motivos em
  [ferramentas.md §20](ferramentas.md#20-sonarqube-scan-actionv7-checkoutv5-e-o-host-como-secret).
- **`secrets.SONAR_HOST_URL`, não `vars.`:** o host foi gravado como secret. Com `vars.` ele seria uma
  string vazia, e o scanner falharia com erro de URL sem apontar a causa.
- **PR de fork não tem análise:** secrets não chegam a forks, e o job falha por falta de token, que é o
  comportamento correto.

## 5. Ruído conhecido no log

| Mensagem                                                          | Origem                                        | Efeito                           |
| :---------------------------------------------------------------- | :-------------------------------------------- | :------------------------------- |
| `ERROR [baseline-browser-mapping] data is over two months old`    | Plugin SonarJS, no Node que ele mesmo instala | Nenhum; não interrompe a análise |
| `Warning: Skipping GPG signature verification`                    | Container do scanner                          | Nenhum                           |
| `[DEP0040] DeprecationWarning: The punycode module is deprecated` | `eslint` 9 → `ajv@6` → `uri-js` → `punycode`  | Nenhum; aviso no post-job        |

Nenhuma vem do código do projeto, e nenhuma se corrige daqui sem adicionar dependência para mascarar
aviso de terceiro.

## 6. Se o LABENS deixar de servir

O plano OSS do SonarQube Cloud é gratuito para repositório público **com licença open source**. A troca
exige um arquivo `LICENSE` (sem ele o projeto pode cair no plano Free), criar a organização no Cloud e
gravar token e host novos nos secrets. O `sonar-project.properties` continua o mesmo, porque host e
token nunca entram nele.
