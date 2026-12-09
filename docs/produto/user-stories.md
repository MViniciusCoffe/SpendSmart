# User Stories

User Stories do SpendSmart derivadas dos requisitos funcionais RF01 a RF16 do
`Documento de Visão` (docs BSI, versão 1.0 de 03/09/2026). Os identificadores `US-0NN` são
estáveis e referenciados pelo [plano de testes](../testes/plano-de-testes.md).

Cada User Story declara os critérios de aceitação que a matriz de casos de teste precisa
verificar. O formato é "Como / Quero / Para que", com critérios no formato
"Dado / Quando / Então".

---

## Bloco 1 — Autenticação e conta

### US-001 — Criar conta

> Como visitante, quero criar uma conta com nome, e-mail, senha, data de nascimento e telefone,
> para começar a controlar minhas finanças.

**Derivada de:** RF01
**Tela:** `src/app/register/page.js`
**Service:** `authService.registerUser` (`src/services/authServices.js`)

| ID        | Critério de aceitação                                                                                       |
| :-------- | :---------------------------------------------------------------------------------------------------------- |
| CA-001.01 | Dado um e-mail ainda não cadastrado, quando submeto o formulário, então a conta é criada e o perfil gravado |
| CA-001.02 | Dado um e-mail já cadastrado, quando submeto, então recebo "E-mail já cadastrado" e nenhuma conta é criada  |
| CA-001.03 | Dado senha com menos de 6 caracteres, quando submeto, então a criação é bloqueada no cliente                |
| CA-001.04 | Dado a criação da conta bem-sucedida, quando a tela carrega, então nenhum erro aparece ao usuário           |

> **Limite conhecido:** se a gravação do perfil falhar, a conta permanece criada no Auth sem
> perfil e sem caminho de recuperação. Ver issue [#25](https://github.com/MViniciusCoffe/SpendSmart/issues/25).

**Cenários formais (Gherkin):**

```gherkin
# language: pt
Funcionalidade: US-001 — Criar conta

  Contexto:
    Dado que sou um visitante no formulário de cadastro

  Cenário: CA-001.01 — Cadastro com dados válidos
    Quando submeto nome, um e-mail ainda não cadastrado, senha válida,
      data de nascimento e telefone
    Então a conta é criada no Supabase Auth
    E o perfil é gravado na tabela profiles com o mesmo id da conta

  Cenário: CA-001.02 — E-mail já cadastrado
    Dado que já existe uma conta com o e-mail "duplicado@exemplo.com"
    Quando submeto o cadastro com esse e-mail
    Então vejo a mensagem "E-mail já cadastrado"
    E nenhuma conta nova é criada

  Cenário: CA-001.03 — Senha com menos de 6 caracteres
    Quando submeto o cadastro com uma senha de menos de 6 caracteres
    Então o envio é bloqueado no cliente antes de qualquer chamada à rede
    E sou orientado sobre o tamanho mínimo da senha

  Cenário: CA-001.04 — Cadastro concluído sem erros visíveis
    Dado que o cadastro foi concluído com sucesso
    Quando a tela seguinte carrega
    Então nenhum erro aparece ao usuário

  Cenário: CT01.04 — Falha na gravação do perfil exige rollback
    Dado que o Auth cria a conta, mas a gravação do perfil falha
    Quando o fluxo de cadastro termina
    Então a conta criada é desfeita (rollback total)
    E vejo uma mensagem de erro, sem caminho de conta órfã

  # CA-001.03 atendido: o cadastro bloqueia senha com menos de 6 caracteres no
  # cliente (#43) e a criação do perfil tem rollback (#25, PR #47).
```

---

### US-002 — Entrar na conta

> Como usuário cadastrado, quero entrar com e-mail e senha, para acessar meus dados.

**Derivada de:** RF02
**Tela:** `src/app/login/page.js`
**Service:** `authService.loginUser` (`src/services/authServices.js`)

| ID        | Critério de aceitação                                                                                                                         |
| :-------- | :-------------------------------------------------------------------------------------------------------------------------------------------- |
| CA-002.01 | Dado credenciais válidas, quando submeto, então sou redirecionado ao dashboard                                                                |
| CA-002.02 | Dado e-mail inexistente ou senha errada, quando submeto, então recebo "E-mail ou senha incorretos" — a mensagem não revela se o e-mail existe |
| CA-002.03 | Dado um e-mail não confirmado, quando submeto, então recebo orientação para confirmar o e-mail                                                |
| CA-002.04 | Dado muitas tentativas seguidas, quando submeto, então recebo aviso de espera em vez de erro genérico                                         |

---

### US-003 — Ver e editar meu perfil

> Como usuário autenticado, quero ver e alterar meus dados cadastrais, para manter informações
> corretas.

**Derivada de:** RF04
**Tela:** `src/app/settings/page.js`
**Service:** `profileService.getProfile` e `profileService.updateProfile` (`src/services/profileService.js`)

| ID        | Critério de aceitação                                                                    |
| :-------- | :--------------------------------------------------------------------------------------- |
| CA-003.01 | Dado uma sessão válida, quando abro a tela, então meus dados atuais aparecem preenchidos |
| CA-003.02 | Dado dados alterados, quando salvo, então o banco registra a alteração                   |
| CA-003.03 | Dado uma nova senha válida, quando envio, então a senha é alterada no Supabase Auth      |
| CA-003.04 | Dado a senha atual repetida, quando envio, então o usuário é avisado sem chamar a API    |

> **CA-003.01 atendido (2026-11-30).** Falhava desde a iteração 1 (BUG-06): a tela não lia o perfil.
> Agora carrega `profileService.getProfile` e abre com nome, data de nascimento e telefone; a senha
> nunca vem preenchida. "Salvar" só liga quando algum campo muda e só os campos alterados vão para o
> `updateProfile`. Telefone apagado grava `null` (é o único campo opcional do cadastro). Teste:
> `tests/e2e/us-003-perfil.spec.js`.
>
> **CA-003.04 em discussão.** O aviso aparece, mas vem do erro `same_password` do Supabase Auth,
> depois da chamada (#11): o cliente não conhece a senha atual. Falta decidir se o critério muda de
> texto ou se a tela passa a pedir a senha atual.

---

### US-004 — Excluir minha conta

> Como usuário autenticado, quero excluir minha conta, para que meus dados financeiros sejam
> removidos permanentemente.

**Derivada de:** RF05
**Tela:** `src/app/settings/page.js`
**Service:** `profileService.deleteAccount` (`src/services/profileService.js`), chamado pelo `AuthContext.deleteAccount`
**Banco:** RPC `public.delete_own_account()` (`supabase/migrations/20261117144356_create_profile_trigger_and_delete_own_account.sql`)

| ID        | Critério de aceitação                                                                                             |
| :-------- | :---------------------------------------------------------------------------------------------------------------- |
| CA-004.01 | Dado uma sessão válida, quando solicito a exclusão, então recebo confirmação de sucesso                           |
| CA-004.02 | Dado uma sessão válida, quando a exclusão conclui, então perfil, categorias e transações são removidos em cascata |
| CA-004.03 | Dado ausência de token válido, quando chamo a RPC, então a operação é rejeitada e o usuário não é excluído        |
| CA-004.04 | Dado a exclusão, quando tento acessar rotas privadas, então sou devolvido ao login                                |

> Desde a #75 não há rota nem chave administrativa: a RPC `delete_own_account()` é `SECURITY DEFINER`
> e apaga só a linha de `auth.uid()` em `auth.users`; as FKs `ON DELETE CASCADE` levam perfil,
> categorias e transações. Sem sessão o banco responde `42501` (HTTP 401). Testes: IT-03 e IT-09
> (`tests/integration/supabase/account.test.js`) e `tests/e2e/us-004-excluir-conta.spec.js`.

---

### US-005 — Acesso restrito às minhas informações

> Como usuário autenticado, quero que ninguém mais veja meus dados, para ter privacidade sobre
> minhas finanças.

**Derivada de:** RF16
**Guarda:** `src/components/withAuth.js`
**Banco:** políticas RLS em `supabase/migrations/1790304277000_create_financial_schema.sql` (bloco guardado por `auth.users`)

| ID        | Critério de aceitação                                                                                                          |
| :-------- | :----------------------------------------------------------------------------------------------------------------------------- |
| CA-005.01 | Dado um visitante sem sessão, quando acesso uma rota privada, então sou redirecionado ao login                                 |
| CA-005.02 | Dado o usuário A autenticado, quando tento ler as categorias do usuário B, então o banco não devolve nenhuma linha             |
| CA-005.03 | Dado o usuário A autenticado, quando tento alterar ou apagar um registro do usuário B, então a operação é rejeitada pelo banco |
| CA-005.04 | Dado uma chamada à RPC `delete_own_account()` sem sessão, então recebo 401 e nada acontece                                     |

> CA-005.02 e CA-005.03 são verificadas contra o Supabase local, onde o RLS existe (IT-01 e IT-02,
> `tests/integration/supabase/rls.test.js`, #30). No PostgreSQL puro e no pg-mem o RLS não é criado,
> porque depende de `auth.users`.

---

## Bloco 2 — Categorias

### US-006 — Criar categoria

> Como usuário autenticado, quero criar uma categoria de receita ou despesa, para classificar
> meus lançamentos.

**Derivada de:** RF06
**Tela:** `src/app/categories/page.js`
**Service:** `categoryService.createCategory` (`src/services/categoryService.js`)

| ID        | Critério de aceitação                                                                                                                 |
| :-------- | :------------------------------------------------------------------------------------------------------------------------------------ |
| CA-006.01 | Dado nome, tipo, descrição e cor, quando salvo, então a categoria é criada e aparece na listagem                                      |
| CA-006.02 | Dado nome, tipo e cor ausentes, quando submeto, então o formulário impede o envio e indica o campo com erro                           |
| CA-006.03 | Dado uma categoria com o mesmo nome, tipo e usuário, quando tento criar, então recebo "Categoria já existe" (código Postgres `23505`) |

**Cenários formais (Gherkin):**

```gherkin
# language: pt
Funcionalidade: US-006 — Criar categoria

  Contexto:
    Dado que estou autenticado
    E estou na tela "Categorias", aba "Adicionar"

  Cenário: CA-006.01 — Criar categoria com dados completos
    Quando preencho o nome "Salário", seleciono o tipo "Receita",
      a descrição "Renda mensal" e a cor "#00AA55"
    E aciono "Salvar Categoria"
    Então a categoria é gravada vinculada ao meu usuário
    E ela passa a aparecer na listagem de categorias
    E fica disponível no seletor de categorias da tela de receitas

  Cenário: CA-006.02 — Envio bloqueado sem os campos obrigatórios
    Quando deixo o nome em branco
    Então o botão "Salvar Categoria" permanece desabilitado
    E nenhuma requisição é enviada ao servidor

  # Nota de especificação: tipo e cor têm valores padrão ("receita" e "#FFFFFF"),
  # portanto o campo efetivamente obrigatório na tela é o nome.

  Cenário: CA-006.03 — Nome duplicado para o mesmo tipo e usuário
    Dado que já existe uma categoria minha chamada "Salário" do tipo "Receita"
    Quando tento criar outra categoria "Salário" do tipo "Receita"
    Então o banco rejeita por unicidade (código Postgres 23505)
    E vejo a mensagem "Categoria já existe. Escolha outro nome."
```

---

### US-007 — Listar categorias

> Como usuário autenticado, quero ver minhas categorias, para escolhê-las nos lançamentos.

**Derivada de:** RF07
**Service:** `categoryService.getCategories` (`src/services/categoryService.js`)

| ID        | Critério de aceitação                                                                                      |
| :-------- | :--------------------------------------------------------------------------------------------------------- |
| CA-007.01 | Dado um usuário com categorias, quando abro a tela, então somente as categorias dele aparecem              |
| CA-007.02 | Dado um usuário sem categorias, quando abro a tela, então a interface informa que não há registros         |
| CA-007.03 | Dado as categorias carregadas, quando as exibo, então o tipo aparece traduzido para "receita" ou "despesa" |
| CA-007.04 | Dado uma conta nova, quando abro a tela, então já existem "Receitas gerais" e "Despesas gerais"            |

> A listagem filtra por `user_id` da sessão no próprio `categoryService` (além do RLS) e a tela
> exibe estado vazio quando não há registros — CA-007.01 e CA-007.02 atendidos na Iteração 2.

**Cenários formais (Gherkin):**

```gherkin
# language: pt
Funcionalidade: US-007 — Listar categorias

  Contexto:
    Dado que estou autenticado

  Cenário: CA-007.01 — Apenas as minhas categorias aparecem
    Dado que existem categorias cadastradas por mim
    E existem categorias cadastradas por outro usuário
    Quando abro a tela "Categorias"
    Então somente as minhas categorias são exibidas

  Cenário: CA-007.02 — Estado vazio informado ao usuário
    Dado que não tenho nenhuma categoria cadastrada
    # Uma conta nova já tem as categorias padrão (CA-007.04): fica sem nenhuma ao excluir as duas
    Quando abro a tela "Categorias"
    Então a interface informa que não há registros
    E sugere a criação da primeira categoria

  Cenário: CA-007.03 — Tipo exibido em português
    Dado que tenho uma categoria do tipo "income" e outra do tipo "expense" no banco
    Quando a listagem é exibida
    Então os tipos aparecem traduzidos como "receita" e "despesa"

  Cenário: CA-007.04 — Conta nova com categorias padrão
    Dado que acabei de criar a minha conta
    Quando abro a tela "Categorias"
    Então já existem "Receitas gerais" e "Despesas gerais"
    E posso editá-las e excluí-las como qualquer outra categoria
```

---

### US-008 — Alterar categoria

> Como usuário autenticado, quero alterar uma categoria existente, para corrigir nome, tipo,
> descrição ou cor.

**Derivada de:** RF08
**Service:** `categoryService.updateCategory` e `countTransactions` (`src/services/categoryService.js`)

| ID        | Critério de aceitação                                                                                                  |
| :-------- | :--------------------------------------------------------------------------------------------------------------------- |
| CA-008.01 | Dado uma categoria minha, quando altero os dados, então as mudanças são persistidas                                    |
| CA-008.02 | Dado nome, tipo e cor iguais aos de outra categoria minha, quando salvo, então o banco rejeita por unicidade           |
| CA-008.03 | Dado uma categoria com transações vinculadas, quando tento mudar o tipo, então a aplicação impede ou explica o impacto |

> CA-008.03 atendido: ao mudar o tipo de uma categoria com transações, um diálogo explica o
> impacto e, se confirmado, as transações passam ao novo tipo. Quem propaga é o banco (FK composta
> com `ON UPDATE CASCADE`, #78), na mesma operação que muda a categoria.

**Cenários formais (Gherkin):**

```gherkin
# language: pt
Funcionalidade: US-008 — Alterar categoria

  Contexto:
    Dado que estou autenticado
    E estou na tela "Categorias", aba "Editar"

  Cenário: CA-008.01 — Alteração persistida
    Dado que seleciono uma categoria minha na lista
    Quando altero o nome para "Mercado", a descrição e a cor
    E aciono "Editar Categoria"
    Então as mudanças são persistidas
    E a listagem passa a exibir os novos dados

  Cenário: CA-008.02 — Nome duplicado com outra categoria minha
    Dado que já tenho as categorias "Mercado" e "Feira", ambas do tipo "Despesa"
    Quando altero o nome de "Feira" para "Mercado" mantendo o tipo "Despesa"
    E aciono "Editar Categoria"
    Então o banco rejeita por unicidade (código Postgres 23505)
    E vejo a mensagem "Já existe outra categoria com este nome."

  Cenário: CA-008.03 — Mudar o tipo de categoria com lançamentos vinculados
    Dado que a categoria "Mercado" do tipo "Despesa" tem transações vinculadas
    Quando tento alterar seu tipo para "Receita"
    Então a aplicação impede a mudança
    E explica que existem lançamentos vinculados e o impacto no dashboard

```

---

### US-009 — Excluir categoria

> Como usuário autenticado, quero excluir uma categoria que não uso, para manter a listagem
> limpa **sem perder meu histórico financeiro**.

**Derivada de:** RF09
**Service:** `categoryService.deleteCategory`, `restoreCategory` e `countTransactions` (`src/services/categoryService.js`)

| ID        | Critério de aceitação                                                                                                                 |
| :-------- | :------------------------------------------------------------------------------------------------------------------------------------ |
| CA-009.01 | Dado uma categoria sem transações, quando excluo, então a categoria é marcada como deletada e some da listagem                        |
| CA-009.02 | Dado uma categoria com transações, quando excluo, então a categoria é marcada como deletada e some da listagem (histórico preservado) |
| CA-009.03 | Dado uma categoria com transações, quando a seleciono para excluir, então a quantidade de usos corresponde aos lançamentos reais      |
| CA-009.04 | Dado uma categoria deletada, quando listo categorias para nova transação, então ela não aparece no dropdown                           |
| CA-009.05 | Dado uma transação com categoria deletada, quando visualizo o detalhe, então a categoria aparece com indicador "deletada"             |
| CA-009.06 | Dado uma categoria deletada sem transações, quando restauro, então a categoria volta a aparecer na listagem                           |

> CA-009.01 a CA-009.06 atendidos: a aba Excluir mostra a quantidade real de
> usos e explica o impacto antes de excluir; transações exibem "Nome (deletada)". A aba Excluir
> também lista as categorias excluídas com a ação "Restaurar" (`categoryService.restoreCategory`).
> Até 2026-11-30 a restauração aparecia com o ID CA-009.02 na tabela e CA-009.05 no Gherkin, repetindo
> IDs de outros critérios; passou a ser CA-009.06.

**Cenários formais (Gherkin):**

```gherkin
# language: pt
Funcionalidade: US-009 — Excluir categoria (soft delete)

  Contexto:
    Dado que estou autenticado
    E estou na tela "Categorias", aba "Excluir"

  Cenário: CA-009.01 — Excluir categoria sem transações (soft delete)
    Dado que a categoria "Viagem" não tem nenhuma transação vinculada
    Quando a seleciono e aciono "Excluir Categoria"
    Então a categoria é marcada como deletada
    E ela some da listagem
    E ela não aparece no dropdown de novas transações

  Cenário: CA-009.02 — Excluir categoria com transações vinculadas (soft delete)
    Dado que a categoria "Mercado" tem transações vinculadas
    Quando a seleciono e aciono "Excluir Categoria"
    Então a categoria é marcada como deletada
    E ela some da listagem
    E as transações existentes mantêm a categoria visível com indicador "deletada"
    E a soma do dashboard continua incluindo essas transações

  Cenário: CA-009.04 — Categoria deletada não aparece para novas transações
    Dado que a categoria "Viagem" foi deletada
    Quando vou registrar uma nova despesa
    Então "Viagem" não aparece no dropdown de categorias

  Cenário: CA-009.05 — Transação com categoria deletada mostra indicador
    Dado que a categoria "Mercado" foi deletada
    E existe uma transação "Compras do mês" vinculada a "Mercado"
    Quando visualizo o detalhe da transação
    Então a categoria aparece como "Mercado (deletada)"

  Cenário: CA-009.06 — Restaurar categoria deletada
    Dado que a categoria "Viagem" foi deletada
    E não tem transações vinculadas
    Quando restauro a categoria
    Então a categoria volta a aparecer na listagem
    E fica disponível no dropdown de novas transações

  Cenário: CA-009.03 — Contagem de usos corresponde aos lançamentos reais
    Dado que a categoria "Mercado" tem 3 transações vinculadas
    Quando a seleciono na aba "Excluir"
    Então o detalhe exibe "Quantidade de usos: 3"
```

> CA-009.01 a CA-009.06 atendidos: a aba Excluir mostra a quantidade real de
> usos e explica o impacto antes de excluir; transações exibem "Nome (deletada)". A aba Excluir
> também lista as categorias excluídas com a ação "Restaurar" (`categoryService.restoreCategory`).
> Até 2026-11-30 a restauração aparecia com o ID CA-009.02 na tabela e CA-009.05 no Gherkin, repetindo
> IDs de outros critérios; passou a ser CA-009.06.

---

## Bloco 3 — Transações

### US-010 — Registrar receita

> Como usuário autenticado, quero registrar uma receita, para acompanhar o que entrou.

**Derivada de:** RF10
**Tela:** `src/app/transactions/page.js`
**Service:** `transactionService.createTransaction` (`src/services/transactionService.js`)

| ID        | Critério de aceitação                                                                                                 |
| :-------- | :-------------------------------------------------------------------------------------------------------------------- |
| CA-010.01 | Dado categoria, valor, título, data e forma de pagamento, quando salvo, então a receita aparece na listagem           |
| CA-010.02 | Dado valor ausente, não numérico ou zero, quando submeto, então o formulário impede o envio e indica o campo com erro |
| CA-010.03 | Dado uma receita registrada, quando consulto, então o título e a data aparecem preenchidos no detalhe                 |
| CA-010.04 | Dado o valor gravado, quando consulto, então o valor tem duas casas decimais e nunca é negativo                       |

> **CA-010.03 atendido.** O título vem do mesmo `TransactionForm` usado para receitas e despesas,
> e o campo enviado bate com o do service (issues #10 e #21, PR #42).

---

### US-011 — Listar receitas

> Como usuário autenticado, quero ver minhas receitas, para conferir o que registrei.

**Derivada de:** RF11
**Service:** `transactionService.getTransactions` (`src/services/transactionService.js`)

| ID        | Critério de aceitação                                                                            |
| :-------- | :----------------------------------------------------------------------------------------------- |
| CA-011.01 | Dado receitas cadastradas, quando abro a tela, então todas aparecem                              |
| CA-011.02 | Dado receitas cadastradas, quando o dashboard carrega, então elas somam para o total de entradas |
| CA-011.03 | Dado receitas de outros usuários, quando consulto, então nenhuma aparece                         |

---

### US-012 — Excluir receita

> Como usuário autenticado, quero excluir uma receita registrada por engano.

**Derivada de:** RF12
**Service:** `transactionService.deleteTransaction` (`src/services/transactionService.js`)

| ID        | Critério de aceitação                                                            |
| :-------- | :------------------------------------------------------------------------------- |
| CA-012.01 | Dado uma receita minha, quando excluo, então a linha é removida                  |
| CA-012.02 | Dado a exclusão, quando o dashboard recalcula, então o total de entradas diminui |

---

### US-013 — Registrar despesa

> Como usuário autenticado, quero registrar uma despesa, para acompanhar o que saiu.

**Derivada de:** RF13
**Tela:** `src/app/transactions/page.js`
**Service:** `transactionService.createTransaction` (`src/services/transactionService.js`)

| ID        | Critério de aceitação                                                                                                     |
| :-------- | :------------------------------------------------------------------------------------------------------------------------ |
| CA-013.01 | Dado categoria, valor, título, data e forma de pagamento, quando salvo, então a despesa aparece na listagem               |
| CA-013.02 | Dado valor ausente, não numérico ou negativo, quando submeto, então o formulário impede o envio e indica o campo com erro |
| CA-013.03 | Dado uma despesa registrada, quando consulto o detalhe, então data e forma de pagamento aparecem preenchidas              |
| CA-013.04 | Dado o valor gravado, quando consulto, então o valor tem duas casas decimais                                              |

> **CA-013.03 atendido.** A tela lê `occurred_on` e `payment_method`, os mesmos campos que o service
> devolve (issue #21, PR #42).

**Cenários formais (Gherkin):**

```gherkin
# language: pt
Funcionalidade: US-013 — Registrar despesa

  Contexto:
    Dado que sou um usuário autenticado na tela de despesas

  Cenário: CA-013.01 — Registro válido
    Dado que selecionei uma categoria de despesa
    Quando preencho valor, título, data e forma de pagamento
      e clico em salvar
    Então a despesa aparece na listagem
    E o total de saídas e o saldo são recalculados

  Cenário: CA-013.02 — Valor ausente, não numérico ou negativo
    Quando submeto o formulário com valor vazio, não numérico ou negativo
    Então o formulário bloqueia o envio e indica o campo com erro
    E nada é persistido

  Cenário: CA-013.03 — Detalhe preenchido (regressão #21)
    Dado que registrei uma despesa com data e forma de pagamento
    Quando abro o detalhe dessa despesa
    Então data e forma de pagamento aparecem preenchidas

  Cenário: CA-013.04 — Formatação monetária
    Dado que registrei uma despesa com valor "1234,5"
    Quando consulto a listagem ou o dashboard
    Então o valor é exibido com duas casas decimais, em R$

  Cenário: CT13.05 — Coerência categoria/transação
    Dado que selecionei uma categoria de receita
    Quando tento registrar uma despesa vinculada a essa categoria
    Então o sistema rejeita o registro
    E nenhuma transação é persistida

  # CA-013.03 atendido (issue #21, PR #42). CT13.05 (tipo da transação igual ao da
  # categoria) é garantido pela aplicação ao mudar o tipo da categoria (CA-008.03).
```

---

### US-014 — Listar despesas

> Como usuário autenticado, quero ver minhas despesas, para conferir o que registrei.

**Derivada de:** RF14
**Service:** `transactionService.getTransactions` (`src/services/transactionService.js`)

| ID        | Critério de aceitação                                                                                         |
| :-------- | :------------------------------------------------------------------------------------------------------------ |
| CA-014.01 | Dado despesas cadastradas, quando abro a tela, então todas aparecem                                           |
| CA-014.02 | Dado despesas cadastradas, quando o dashboard carrega, então elas somam para o total de saídas e para o saldo |
| CA-014.03 | Dado despesas de outros usuários, quando consulto, então nenhuma aparece                                      |

---

### US-015 — Excluir despesa

> Como usuário autenticado, quero excluir uma despesa registrada por engano.

**Derivada de:** RF15
**Service:** `transactionService.deleteTransaction` (`src/services/transactionService.js`)

| ID        | Critério de aceitação                                                |
| :-------- | :------------------------------------------------------------------- |
| CA-015.01 | Dado uma despesa minha, quando excluo, então a linha é removida      |
| CA-015.02 | Dado a exclusão, quando o dashboard recalcula, então o saldo aumenta |

---

## Bloco 4 — Visualização

### US-016 — Consultar o dashboard

> Como usuário autenticado, quero ver um resumo das minhas finanças, para avaliar minha situação
> sem percorrer cada lançamento.

**Derivada de:** RF10 a RF15 agregadas (não há RF próprio no Documento de Visão)
**Tela:** `src/app/dashboard/page.js`

| ID        | Critério de aceitação                                                                                                              |
| :-------- | :--------------------------------------------------------------------------------------------------------------------------------- |
| CA-016.01 | Dado receitas e despesas, quando o dashboard carrega, então saldo, total de entradas e total de saídas aparecem formatados em real |
| CA-016.02 | Dado lançamentos agrupados por categoria, quando o dashboard carrega, então os gráficos por categoria refletem os valores reais    |
| CA-016.03 | Dado um usuário sem lançamentos, quando o dashboard carrega, então a tela não exibe NaN nem quebra                                 |
| CA-016.04 | Dado falha ao buscar dados, quando o dashboard carrega, então o usuário vê uma mensagem de erro e não uma tela vazia               |

> CA-016.04 é apenas parcialmente atendido: é o único ponto do projeto que exibe erro ao
> usuário. As demais telas registram a falha apenas no console.

---

## Rastreabilidade

| Requisito | User Story                                                                                    |
| :-------- | :-------------------------------------------------------------------------------------------- |
| RF01      | US-001                                                                                        |
| RF02      | US-002                                                                                        |
| RF03      | Coberto por US-003 — a listagem de usuários não existe no produto; há apenas o próprio perfil |
| RF04      | US-003                                                                                        |
| RF05      | US-004                                                                                        |
| RF06      | US-006                                                                                        |
| RF07      | US-007                                                                                        |
| RF08      | US-008                                                                                        |
| RF09      | US-009                                                                                        |
| RF10      | US-010                                                                                        |
| RF11      | US-011                                                                                        |
| RF12      | US-012                                                                                        |
| RF13      | US-013                                                                                        |
| RF14      | US-014                                                                                        |
| RF15      | US-015                                                                                        |
| RF16      | US-005                                                                                        |

RF03 ("consultar os usuários cadastrados") foi o único requisito sem correspondência direta:
ele pressupõe que um usuário autenticado possa listar outros usuários, o que seria uma falha de
segurança no produto. A interpretação adotada foi restrita ao próprio perfil, registrada em
US-003.
