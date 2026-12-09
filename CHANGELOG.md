# Changelog

## [0.7.1](https://github.com/MViniciusCoffe/SpendSmart/compare/v0.7.0...v0.7.1) (2026-12-09)


### Documentação

* aponta os comentários do deploy.yml para o deploy.md ([b59c23e](https://github.com/MViniciusCoffe/SpendSmart/commit/b59c23e17d7e9f816820922395f291308fc2316f))
* arquiva as entregas da disciplina em docs/disciplina ([334201d](https://github.com/MViniciusCoffe/SpendSmart/commit/334201d0e3c4a7e5eddf8583a47aeb971e7ccaf0))
* atualiza a arquitetura, o banco e as convenções ao código atual ([f4718a9](https://github.com/MViniciusCoffe/SpendSmart/commit/f4718a9541266498940aa00c57fd408529db9721))
* diagrama entidade-relacionamento do banco com as chaves e a FK composta ([69d384c](https://github.com/MViniciusCoffe/SpendSmart/commit/69d384c0f525be171f0affaef675cc7375c9ada6))
* diagramas C4 de contexto e containers na arquitetura ([98b826c](https://github.com/MViniciusCoffe/SpendSmart/commit/98b826c9b279d3c5602e3f23ae5c248434a820ae))
* fluxo do deploy em diagrama no deploy.md ([f31d151](https://github.com/MViniciusCoffe/SpendSmart/commit/f31d151ae05d500ab023cbce7406090796cee6ca))
* funde os guias de execução, ambientes e deploy em docs/desenvolvimento ([cf42ff9](https://github.com/MViniciusCoffe/SpendSmart/commit/cf42ff9110d4556dbbda64288152de9c74e74caa))
* limpa o log de decisões e reduz o sonarqube.md aos motivos ([8451135](https://github.com/MViniciusCoffe/SpendSmart/commit/84511358f63c6d2d3305a82a2c98be1ea5c75719))
* organiza os documentos vivos em pastas por assunto ([2e0b106](https://github.com/MViniciusCoffe/SpendSmart/commit/2e0b106716689ece3ef418de706f05c9b705c626))
* reduz o README a porta de entrada e cria o índice de docs/ ([f86f8a9](https://github.com/MViniciusCoffe/SpendSmart/commit/f86f8a95575506d83b04789e1087a6c86c52ffcc))
* reescreve a visão do produto e tira o status das user stories ([018c126](https://github.com/MViniciusCoffe/SpendSmart/commit/018c126498312e8d4312b7dd03757b5fb3f84f7d))
* reescreve o plano de testes como estratégia e separa a carga ([ada9572](https://github.com/MViniciusCoffe/SpendSmart/commit/ada9572b2a2347c3321f91c0b226b3d4ca99f14d))
* reorganiza a documentação por assunto, sem dados voláteis ([7532bc2](https://github.com/MViniciusCoffe/SpendSmart/commit/7532bc2abca9f472d898aa265af23b8ea261ae38))
* separa o log de decisões em um arquivo por decisão ([cf88870](https://github.com/MViniciusCoffe/SpendSmart/commit/cf8887099430e15b1e24e0f3ff1eff252eda2c6b))
* troca o "reavaliar nunca" por condições reais nas decisões ([e303eb7](https://github.com/MViniciusCoffe/SpendSmart/commit/e303eb730a91cd68e1e1c50c259053662ef753d2))

## [0.7.0](https://github.com/MViniciusCoffe/SpendSmart/compare/v0.6.0...v0.7.0) (2026-12-09)


### Funcionalidades

* categorias padrão para cada conta, inclusive as existentes ([#116](https://github.com/MViniciusCoffe/SpendSmart/issues/116)) ([0bb0b91](https://github.com/MViniciusCoffe/SpendSmart/commit/0bb0b91c855a61140767a72d2d453b846e8d5256))


### Documentação

* registra a [#128](https://github.com/MViniciusCoffe/SpendSmart/issues/128) nos defeitos conhecidos do README ([665ffc9](https://github.com/MViniciusCoffe/SpendSmart/commit/665ffc952541e125e433865c7066e5b2c072c4e9))

## [0.6.0](https://github.com/MViniciusCoffe/SpendSmart/compare/v0.5.4...v0.6.0) (2026-12-08)


### Funcionalidades

* limita o /api/status a 60 requisições por minuto por IP ([652608f](https://github.com/MViniciusCoffe/SpendSmart/commit/652608f505fd2c5b2200a10eeec6ba04932f86e6))

## [0.5.4](https://github.com/MViniciusCoffe/SpendSmart/compare/v0.5.3...v0.5.4) (2026-12-08)


### Documentação

* adiciona o test:load na tabela de scripts do README ([c9dccfd](https://github.com/MViniciusCoffe/SpendSmart/commit/c9dccfdde0478d6e8ffb5083c40a4ffc076fe0bd))
* corrige a leitura do teste de carga no plano de testes ([141c059](https://github.com/MViniciusCoffe/SpendSmart/commit/141c0597f08ba44cce64ca2c86f36291fd7b2129))

## [0.5.3](https://github.com/MViniciusCoffe/SpendSmart/compare/v0.5.2...v0.5.3) (2026-12-08)


### Correções

* escapa todos os caracteres especiais nas regex dos testes de aceitação ([1793e46](https://github.com/MViniciusCoffe/SpendSmart/commit/1793e46aa7a67a0addeb5d4869efbc3a219c1a18))


### Documentação

* documenta os tipos e os limites de linha dos commits ([3d59aa5](https://github.com/MViniciusCoffe/SpendSmart/commit/3d59aa54ea2c94faef62f2b780adec578ff4d62d))
* documenta os tipos e os limites de linha dos commits ([c0f4689](https://github.com/MViniciusCoffe/SpendSmart/commit/c0f4689449c61b8ba97a7d7823ef0dfa36729ec0))

## [0.5.2](https://github.com/MViniciusCoffe/SpendSmart/compare/v0.5.1...v0.5.2) (2026-12-01)


### Correções

* carrega o perfil em Configurações e salva só os campos alterados ([61a976d](https://github.com/MViniciusCoffe/SpendSmart/commit/61a976d28541a3276c9e56e757b2aa96c23c505f))
* corrige os defeitos da revisão dos use cases ([7e3a3f9](https://github.com/MViniciusCoffe/SpendSmart/commit/7e3a3f995ec82a6afb9496024da1e7e5f407be67))
* liga as mensagens de erro aos campos dos formulários de categoria e transação ([5b32551](https://github.com/MViniciusCoffe/SpendSmart/commit/5b32551130451bc6261941613fe92fa355dc445e))
* mantém o loading do AuthContext até a busca de perfil mais recente terminar ([60a65b4](https://github.com/MViniciusCoffe/SpendSmart/commit/60a65b4207701f0dcf47505e103d4d5e73256e01))
* mostra o valor com duas casas na edição de transação ([91c4daf](https://github.com/MViniciusCoffe/SpendSmart/commit/91c4daff0438eaf1063505536d189033e43e5283))


### Documentação

* indica no relatório que o BUG-06 foi corrigido no UC-02 ([63521b6](https://github.com/MViniciusCoffe/SpendSmart/commit/63521b6c3a3752d0cb69bd3bdd01743a092b813c))
* registra a revisão dos use cases e alinha as user stories ao código ([550444e](https://github.com/MViniciusCoffe/SpendSmart/commit/550444ee1ba3caaf4ade26188a058fe181ad8920))

## [0.5.1](https://github.com/MViniciusCoffe/SpendSmart/compare/v0.5.0...v0.5.1) (2026-11-21)


### Documentação

* **devops:** organiza relatórios em docs/devops ([#107](https://github.com/MViniciusCoffe/SpendSmart/issues/107)) ([5c2b539](https://github.com/MViniciusCoffe/SpendSmart/commit/5c2b5392042409999ce37aabac7e76a93ad64229))
* **devops:** relatórios de DevOps e CI/CD em docs/devops ([#107](https://github.com/MViniciusCoffe/SpendSmart/issues/107)) ([961f757](https://github.com/MViniciusCoffe/SpendSmart/commit/961f757741d6f43db87c9f4fa3f2123bc3754fda))
* **p5:** adiciona relatório de CI/CD e links ([#107](https://github.com/MViniciusCoffe/SpendSmart/issues/107)) ([bd17d00](https://github.com/MViniciusCoffe/SpendSmart/commit/bd17d00edb44004df46de92b12e0ec46cff34542))
* **p5:** registra links dos PRs de entrega ([#107](https://github.com/MViniciusCoffe/SpendSmart/issues/107)) ([22aa11f](https://github.com/MViniciusCoffe/SpendSmart/commit/22aa11f28e6ea21e6b7f8f4f683a0541d1076069))
* **p5:** registra revalidação do health ([#107](https://github.com/MViniciusCoffe/SpendSmart/issues/107)) ([b9cb603](https://github.com/MViniciusCoffe/SpendSmart/commit/b9cb603b1dedeaf2a79fc2add54c41fa474173a8))

## [0.5.0](https://github.com/MViniciusCoffe/SpendSmart/compare/v0.4.2...v0.5.0) (2026-11-20)


### Funcionalidades

* adiciona o /health como checagem de prontidão para o smoke test pós-deploy ([26bc6b7](https://github.com/MViniciusCoffe/SpendSmart/commit/26bc6b77306a77c44bdf717517f1e4fb63def44a))
* inclui no /health o commit da versão que respondeu ([674bb88](https://github.com/MViniciusCoffe/SpendSmart/commit/674bb8891a5f3ff383cd4f676318121c29727e9b))


### Refatoração

* extrai as checagens de banco e Auth do /api/status para um módulo compartilhado ([0173515](https://github.com/MViniciusCoffe/SpendSmart/commit/01735157055aa381ec4a02c98ebc327081016f0f))


### Documentação

* lista os scripts test:e2e:ui e test:e2e:headed no README ([f08d4de](https://github.com/MViniciusCoffe/SpendSmart/commit/f08d4de260fba31ab681123a0f36664dbe16699d))

## [0.4.2](https://github.com/MViniciusCoffe/SpendSmart/compare/v0.4.1...v0.4.2) (2026-11-18)


### Correções

* achados restantes da auditoria de acessibilidade ([#82](https://github.com/MViniciusCoffe/SpendSmart/issues/82)) ([d96c82f](https://github.com/MViniciusCoffe/SpendSmart/commit/d96c82fbc157cd4b8e5ed7c4254e4a536d3b2b50))
* corrige o nível dos títulos do rodapé nas páginas públicas ([#82](https://github.com/MViniciusCoffe/SpendSmart/issues/82)) ([059cfdb](https://github.com/MViniciusCoffe/SpendSmart/commit/059cfdb42f53efaf419262be79ad5ab8199f19f4))
* liga ao campo o erro de senha curta do cadastro ([#82](https://github.com/MViniciusCoffe/SpendSmart/issues/82)) ([c41f837](https://github.com/MViniciusCoffe/SpendSmart/commit/c41f837cdf7a9f64bbb3b7025a54a97d17ebf95b))
* remove saltos de nível de título nas telas privadas ([#82](https://github.com/MViniciusCoffe/SpendSmart/issues/82)) ([6a44422](https://github.com/MViniciusCoffe/SpendSmart/commit/6a44422985d6ccf5a884602bdb1464ed632b11e1))
* traduz para português os rótulos de acessibilidade ([#82](https://github.com/MViniciusCoffe/SpendSmart/issues/82)) ([356b31e](https://github.com/MViniciusCoffe/SpendSmart/commit/356b31e8838943fe8b53c498b44e9d15f3e07ce6))


### Documentação

* alinha o estado do projeto e as issues abertas com o GitHub ([9a0ada5](https://github.com/MViniciusCoffe/SpendSmart/commit/9a0ada5e98aa09a009d3735154151441fe9fd214))
* registra as convenções de acessibilidade e a regra heading-order ([#82](https://github.com/MViniciusCoffe/SpendSmart/issues/82)) ([6713f97](https://github.com/MViniciusCoffe/SpendSmart/commit/6713f97e40b5d9a9d1ef883fa6451eb725e5f7ea))

## [0.4.1](https://github.com/MViniciusCoffe/SpendSmart/compare/v0.4.0...v0.4.1) (2026-11-17)


### Correções

* garante no banco o tipo e o dono da categoria na transação ([#78](https://github.com/MViniciusCoffe/SpendSmart/issues/78)) ([b7a505d](https://github.com/MViniciusCoffe/SpendSmart/commit/b7a505d1dd532062d493e73bab9da5791f2bd9fa))

## [0.4.0](https://github.com/MViniciusCoffe/SpendSmart/compare/v0.3.0...v0.4.0) (2026-11-17)


### Funcionalidades

* **db:** cria o perfil por trigger e exclui a conta pela RPC delete_own_account ([#75](https://github.com/MViniciusCoffe/SpendSmart/issues/75)) ([0dbfe77](https://github.com/MViniciusCoffe/SpendSmart/commit/0dbfe776b326bc331bfbcb4a226e2cc433a366a6))
* elimina a SUPABASE_SERVICE_ROLE_KEY da aplicação ([#75](https://github.com/MViniciusCoffe/SpendSmart/issues/75)) ([7a22131](https://github.com/MViniciusCoffe/SpendSmart/commit/7a221315e7ffe01a347fbfb33cf50e573e75322b))


### Refatoração

* remove as rotas privilegiadas e a chave secreta da aplicação ([#75](https://github.com/MViniciusCoffe/SpendSmart/issues/75)) ([40834de](https://github.com/MViniciusCoffe/SpendSmart/commit/40834dea9586bf3baf357afa6fd11e95b649df00))


### Documentação

* registra o fim da chave secreta na aplicação ([#75](https://github.com/MViniciusCoffe/SpendSmart/issues/75)) ([dba03a7](https://github.com/MViniciusCoffe/SpendSmart/commit/dba03a76a6977f52558533fc82c7fa64bcbe32e7))

## [0.3.0](https://github.com/MViniciusCoffe/SpendSmart/compare/v0.2.3...v0.3.0) (2026-11-16)


### Funcionalidades

* sincroniza o AuthContext com mudanças de sessão de outras abas ([#67](https://github.com/MViniciusCoffe/SpendSmart/issues/67)) ([54314f5](https://github.com/MViniciusCoffe/SpendSmart/commit/54314f52d26b59e27c91ea73de8b3e4ccb51d3bc))


### Correções

* remove o cache de sessão do baseService ([#76](https://github.com/MViniciusCoffe/SpendSmart/issues/76)) ([39a1c04](https://github.com/MViniciusCoffe/SpendSmart/commit/39a1c04c2cb85e6c9cc478e8f39f82a7c6c62239))
* traduz falha de rede nos services ([cacf443](https://github.com/MViniciusCoffe/SpendSmart/commit/cacf44337cad36ab89a41c181fe14c393699cf33))
* troca de usuário na mesma aba e sessão sincronizada entre abas ([#67](https://github.com/MViniciusCoffe/SpendSmart/issues/67), [#76](https://github.com/MViniciusCoffe/SpendSmart/issues/76), [#77](https://github.com/MViniciusCoffe/SpendSmart/issues/77)) ([cefcdef](https://github.com/MViniciusCoffe/SpendSmart/commit/cefcdef95aa2f4696ad075c4567d8b497fc3f7c9))


### Refatoração

* coloca o profileService no padrão dos services ([#77](https://github.com/MViniciusCoffe/SpendSmart/issues/77)) ([083fce5](https://github.com/MViniciusCoffe/SpendSmart/commit/083fce57c7582d8d249cc8b77db96ade8476d740))


### Documentação

* registra a correção da sessão e o fechamento da [#67](https://github.com/MViniciusCoffe/SpendSmart/issues/67), [#76](https://github.com/MViniciusCoffe/SpendSmart/issues/76) e [#77](https://github.com/MViniciusCoffe/SpendSmart/issues/77) ([35b452f](https://github.com/MViniciusCoffe/SpendSmart/commit/35b452fdf5de1f2f000a27c1dbb5039cc8a4d012))
* registra a fixação de sessão pela URL como defeito conhecido ([#91](https://github.com/MViniciusCoffe/SpendSmart/issues/91)) ([006a1dd](https://github.com/MViniciusCoffe/SpendSmart/commit/006a1ddd19f21354df96a3f381280f1d5acc4262))

## [0.2.3](https://github.com/MViniciusCoffe/SpendSmart/compare/v0.2.2...v0.2.3) (2026-11-08)


### Documentação

* evidências do ST-02 e suíte E2E com 15 testes ([#83](https://github.com/MViniciusCoffe/SpendSmart/issues/83)) ([ee711cc](https://github.com/MViniciusCoffe/SpendSmart/commit/ee711cceee7565a49b44c295428c56751a237e31))
* revisão do ST-02 com controle negativo e critérios de validação corrigidos ([#83](https://github.com/MViniciusCoffe/SpendSmart/issues/83)) ([2616479](https://github.com/MViniciusCoffe/SpendSmart/commit/2616479a68adb877325380b48619c2de0de1fa1a))

## [0.2.2](https://github.com/MViniciusCoffe/SpendSmart/compare/v0.2.1...v0.2.2) (2026-11-08)


### Correções

* contraste do texto atenuado abaixo de 4,5:1 (WCAG 1.4.3) ([#83](https://github.com/MViniciusCoffe/SpendSmart/issues/83)) ([f224db1](https://github.com/MViniciusCoffe/SpendSmart/commit/f224db1051ba32e246adce96d32f9e19c6b8a294))
* e-mail já cadastrado oferece entrar em vez de "Tente novamente" ([#83](https://github.com/MViniciusCoffe/SpendSmart/issues/83)) ([3368ea8](https://github.com/MViniciusCoffe/SpendSmart/commit/3368ea84c8d2ad433f4d65407097971aa7e6e51b))


### Documentação

* link do PR [#84](https://github.com/MViniciusCoffe/SpendSmart/issues/84) no relatório da P3 ([#83](https://github.com/MViniciusCoffe/SpendSmart/issues/83)) ([1a6dd20](https://github.com/MViniciusCoffe/SpendSmart/commit/1a6dd201f6ecc7ef31eba782b9eaa5d5d51e3f50))
* relatório da P3 (testes de sistema, IA instrumental e acessibilidade) ([#83](https://github.com/MViniciusCoffe/SpendSmart/issues/83)) ([ee34ebb](https://github.com/MViniciusCoffe/SpendSmart/commit/ee34ebb8d4ede708d37b4e5cd2a2292909fed6a3))

## [0.2.1](https://github.com/MViniciusCoffe/SpendSmart/compare/v0.2.0...v0.2.1) (2026-11-07)


### Documentação

* liga defeitos às issues [#75](https://github.com/MViniciusCoffe/SpendSmart/issues/75)-[#78](https://github.com/MViniciusCoffe/SpendSmart/issues/78) e evita CI duplicado nos PRs ([0cca571](https://github.com/MViniciusCoffe/SpendSmart/commit/0cca5717f185ec5b8029867ed8e4804dd4e1e6ed))
* liga os defeitos conhecidos às issues [#75](https://github.com/MViniciusCoffe/SpendSmart/issues/75)-[#78](https://github.com/MViniciusCoffe/SpendSmart/issues/78) e atualiza IT-08/IT-09 ([36c16da](https://github.com/MViniciusCoffe/SpendSmart/commit/36c16daf3c6a225b66eda7e6c3563e6e7f9aa1ca))

## [0.2.0](https://github.com/MViniciusCoffe/SpendSmart/compare/v0.1.0...v0.2.0) (2026-11-07)


### Funcionalidades

* adiciona Open Graph por página nas rotas públicas ([06bf3f4](https://github.com/MViniciusCoffe/SpendSmart/commit/06bf3f4155304986b9329b935fb88c16c8ac4561))
* **api:** devolve a versão no /api/health ([#56](https://github.com/MViniciusCoffe/SpendSmart/issues/56)) ([a93c7e0](https://github.com/MViniciusCoffe/SpendSmart/commit/a93c7e0daaff9287e3cdbd43ad8564bda6e449e8))
* **db:** adiciona health_check() para checar o banco com a chave pública ([4c94626](https://github.com/MViniciusCoffe/SpendSmart/commit/4c946260ae6d7c86057737a1f39624815cf1abd3))
* **db:** restringe os privilégios das tabelas e tira o acesso do anon ([d5090c6](https://github.com/MViniciusCoffe/SpendSmart/commit/d5090c653124e08e3bda8fe974c69f831a2284a2))
* gera a imagem de Open Graph a partir do código ([7e282c6](https://github.com/MViniciusCoffe/SpendSmart/commit/7e282c609c1e16999f2d89d922b18781bf87f3c8))
* **security:** adiciona CSP com nonce, headers de segurança e metadados por rota ([#24](https://github.com/MViniciusCoffe/SpendSmart/issues/24)) ([b672579](https://github.com/MViniciusCoffe/SpendSmart/commit/b672579255be30b7a257012f1e126553ad548871))
* **security:** exige nonce em &lt;style&gt; e libera só o atributo style na CSP ([#24](https://github.com/MViniciusCoffe/SpendSmart/issues/24)) ([7a9360d](https://github.com/MViniciusCoffe/SpendSmart/commit/7a9360de1728a79a9594342180dc03d9820ab127))


### Correções

* **api:** cria o cliente admin na requisição e corrige as checagens do /api/status ([bde1673](https://github.com/MViniciusCoffe/SpendSmart/commit/bde1673fadb9c90a81a51a056e47f3b728add244))
* **api:** inclui o código do /api/status sem o cliente admin ([95aff41](https://github.com/MViniciusCoffe/SpendSmart/commit/95aff41be1a9fe752dc35bc9d3e6a2227b861d08))
* **api:** não devolve erro interno nas rotas privilegiadas e trata corpo inválido ([d21cf48](https://github.com/MViniciusCoffe/SpendSmart/commit/d21cf48edf58a4ef4dae8cc3124b4464cd63e9f3))
* **api:** tira o cliente admin do /api/status e remove checagens de serviços não usados ([26bd9a1](https://github.com/MViniciusCoffe/SpendSmart/commit/26bd9a1155e4f4d67df20324ca5212eb43b07526))
* **migrations:** remove migrations .js duplicadas ([#8](https://github.com/MViniciusCoffe/SpendSmart/issues/8)) ([57c0efd](https://github.com/MViniciusCoffe/SpendSmart/commit/57c0efda11e5fe4b4eaec8e5cf1322f0113f9793))
* **test:** aplica collectCoverageFrom no nível global do Jest ([c207bba](https://github.com/MViniciusCoffe/SpendSmart/commit/c207bba3bb7836acd000d74b231564eb460e3c0e))
* traduz o erro de senha igual à atual e valida o tamanho antes do envio ([#11](https://github.com/MViniciusCoffe/SpendSmart/issues/11)) ([336c1ae](https://github.com/MViniciusCoffe/SpendSmart/commit/336c1aebde902ae74aa79a9bb2ef8e51e97313c6))


### Refatoração

* remove configuração webpack sem efeito do next.config.js ([5fbf62c](https://github.com/MViniciusCoffe/SpendSmart/commit/5fbf62cdc87f88a8035139c452d8a195aba7b09f))
* **services:** pede colunas explícitas no retorno de insert e update ([cfb1acb](https://github.com/MViniciusCoffe/SpendSmart/commit/cfb1acbe70898c33c95f26f778c7dcb659d6e87f))
* **services:** remove `utils.js` sem uso ([72c2c08](https://github.com/MViniciusCoffe/SpendSmart/commit/72c2c08d2c15e6fbaa14514c29609111d57d006e))
* **status:** remove revalidate sem efeito e import de tipo em runtime ([48949c2](https://github.com/MViniciusCoffe/SpendSmart/commit/48949c2982c64367577a834927e418758ca78b38))


### Documentação

* adiciona comportamento da preview em `environment.md` ([afe12b8](https://github.com/MViniciusCoffe/SpendSmart/commit/afe12b83e5dbb78845d35ce7ae928b880bd71869))
* adiciona templates de issue/PR e SECURITY.md ([#52](https://github.com/MViniciusCoffe/SpendSmart/issues/52), [#54](https://github.com/MViniciusCoffe/SpendSmart/issues/54)) ([0c5c873](https://github.com/MViniciusCoffe/SpendSmart/commit/0c5c873d3cf9b3cde54b5f7e53adc25f27ba1276))
* atualiza arquitetura para refletir o estado atual do projeto ([05e2765](https://github.com/MViniciusCoffe/SpendSmart/commit/05e27652b9b8bf4f30b72bb707879d9bae180b1f))
* atualiza contagem de testes ([804621c](https://github.com/MViniciusCoffe/SpendSmart/commit/804621cb44a0e781c48de821f12d5734820f2693))
* atualiza contagens de testes e score de mutação ([9b0e637](https://github.com/MViniciusCoffe/SpendSmart/commit/9b0e637bc3a9e69235f3b8a31046bc0accc5a1a9))
* atualiza documentação para refletir estado atual dos testes e implementação ([27dc61a](https://github.com/MViniciusCoffe/SpendSmart/commit/27dc61a5017ba26482845faff99040a4dd977811))
* atualiza plano de testes com o escopo da P3 e o estado real da suíte ([dc64869](https://github.com/MViniciusCoffe/SpendSmart/commit/dc64869daeb764a701d6ef847ad8dcb77430bd34))
* cria convenções de código e registra defeitos e privilégios fora do AGENTS ([cc857d2](https://github.com/MViniciusCoffe/SpendSmart/commit/cc857d23518c6f11f4b42cf4e3a335f96d9070e2))
* documenta ambientes separados e o fluxo de migrations ([#20](https://github.com/MViniciusCoffe/SpendSmart/issues/20)) ([c929b6d](https://github.com/MViniciusCoffe/SpendSmart/commit/c929b6d7950969c05955ea6068da9aaca5557c60))
* explica que o dry-run não testa o SQL e que infra:reset apaga os dados locais ([93c78b4](https://github.com/MViniciusCoffe/SpendSmart/commit/93c78b4ff1ab165efde5dcf51ae8c904e1c543f9))
* registra as decisões de automação e atualiza contagens ([5c42f9a](https://github.com/MViniciusCoffe/SpendSmart/commit/5c42f9a2fc867c9c6c7a0c049a9f32fdd3b01c09))
* registra remoção do drift do projeto de Preview ([#20](https://github.com/MViniciusCoffe/SpendSmart/issues/20)) ([27f6b32](https://github.com/MViniciusCoffe/SpendSmart/commit/27f6b328caeade59539eae507532054a26719599))
