# Visão do produto

## 1. Problema

Pessoas físicas sem formação em gestão financeira costumam controlar o próprio dinheiro em
planilhas, anotações e memória. Os gastos e receitas ficam espalhados, o saldo real é difícil de
calcular e a privacidade dos dados depende de planilhas circulando por e-mail e mensagem.

## 2. Produto

O SpendSmart é um aplicativo web **pessoal** de controle financeiro, em português do Brasil. O
usuário cria uma conta, organiza categorias de receita e despesa, registra lançamentos e acompanha
o saldo num dashboard com gráficos.

Cada conta enxerga só os próprios dados, e não existe perfil administrativo: todos os usuários têm as
mesmas permissões sobre o que é seu. A privacidade entre contas é o requisito de segurança central
(RNF04).

| Módulo       | Operações                                                                       |
| :----------- | :------------------------------------------------------------------------------ |
| Autenticação | Cadastro, login e logout                                                        |
| Perfil       | Consulta e alteração dos dados cadastrais, troca de senha, exclusão da conta    |
| Categorias   | Cadastro, consulta, alteração e exclusão; conta nova já vem com duas categorias |
| Transações   | Cadastro, consulta, edição e exclusão de receitas e despesas                    |
| Dashboard    | Saldo, totais de entradas e saídas, gráficos por categoria                      |

**Fora do escopo** enquanto não houver decisão registrada em issue: relatórios, metas financeiras,
notificações, multiusuário (contas compartilhadas) e aplicativo móvel nativo.

## 3. Requisitos funcionais

Os IDs são estáveis e referenciados pelas [user stories](user-stories.md) e pelos testes. Prioridade:
P0 essencial, P1 desejável.

| ID   | Requisito           | Prioridade | Descrição                                                                                               | US     |
| :--- | :------------------ | :--------- | :------------------------------------------------------------------------------------------------------ | :----- |
| RF01 | Cadastrar usuário   | P0         | Nome completo, e-mail, senha, data de nascimento e telefone; e-mail repetido é recusado                 | US-001 |
| RF02 | Realizar login      | P0         | E-mail e senha, com mensagem que não revela se o e-mail existe                                          | US-002 |
| RF03 | Consultar perfil    | P0         | Só os dados do próprio usuário; não existe listagem de outros usuários                                  | US-003 |
| RF04 | Alterar perfil      | P0         | Nome, senha, data de nascimento e telefone do próprio perfil                                            | US-003 |
| RF05 | Excluir conta       | P1         | Exclusão definitiva da conta, com perfil, categorias e transações                                       | US-004 |
| RF06 | Cadastrar categoria | P0         | Nome, tipo (receita ou despesa), descrição e cor                                                        | US-006 |
| RF07 | Listar categorias   | P0         | As categorias do usuário, incluindo as duas padrão de uma conta nova                                    | US-007 |
| RF08 | Alterar categoria   | P1         | Nome, tipo, descrição e cor, sem repetir nome e tipo na mesma conta                                     | US-008 |
| RF09 | Excluir categoria   | P1         | Exclusão lógica; as transações vinculadas continuam no histórico, com a categoria marcada como excluída | US-009 |
| RF10 | Cadastrar receita   | P0         | Categoria, valor, título, data e forma de pagamento                                                     | US-010 |
| RF11 | Listar receitas     | P0         | As receitas do usuário                                                                                  | US-011 |
| RF12 | Excluir receita     | P1         | Exclusão de uma receita                                                                                 | US-012 |
| RF13 | Cadastrar despesa   | P0         | Categoria, valor, título, data e forma de pagamento                                                     | US-013 |
| RF14 | Listar despesas     | P0         | As despesas do usuário                                                                                  | US-014 |
| RF15 | Excluir despesa     | P1         | Exclusão de uma despesa                                                                                 | US-015 |
| RF16 | Proteger operações  | P0         | Páginas privadas exigem sessão, e o banco só devolve as linhas do próprio usuário                       | US-005 |

O dashboard (US-016) agrega RF10 a RF15.

## 4. Requisitos não funcionais

Como cada um é verificado: [estratégia de testes](../testes/estrategia.md#8-requisitos-não-funcionais).

| ID    | Requisito                 | Descrição                                                                                 |
| :---- | :------------------------ | :---------------------------------------------------------------------------------------- |
| RNF01 | Tecnologia                | Next.js sobre Node.js, sem servidor HTTP próprio; só rotas serverless públicas            |
| RNF02 | Comunicação               | JSON: o navegador fala com o Supabase pelo PostgREST, e as rotas respondem JSON           |
| RNF03 | Persistência              | PostgreSQL com constraints, índices e migrations versionadas; dinheiro em `numeric(12,2)` |
| RNF04 | Autenticação e isolamento | Sessão do Supabase Auth; nenhum dado de um usuário visível a outro                        |
| RNF05 | Acesso entre origens      | CORS configurado no painel do Supabase, não no código                                     |
| RNF06 | Execução                  | Porta 3000 em desenvolvimento; produção na Vercel, sem porta exposta                      |
| RNF07 | Manutenibilidade          | Interface, regra de negócio, cliente do banco e rotas separados em camadas                |

## 5. Restrições

- **JavaScript, sem TypeScript.** Migrar exige discussão e avaliação do custo sobre a base existente.
- **Supabase Auth é a única autenticação**, e o isolamento entre contas é garantido no banco (RLS).
- **Navegador moderno.** Não há requisito de compatibilidade com navegadores legados.
