# Relatório de Testes de Aceitação — Revisão dos use cases (US-001 a US-016)

Revisão de todos os critérios de aceitação de [user-stories.md](../../produto/user-stories.md) no navegador, depois
das entregas da T5 e da P4, para conferir se a aplicação faz o que a documentação diz. Os defeitos
achados foram corrigidos na branch `fix/revisao-use-cases` (Seção 5).

---

## 1. Identificação

| Campo            | Valor                                                                                |
| :--------------- | :----------------------------------------------------------------------------------- |
| Responsável      | Marcus Vinícius — `@MViniciusCoffe`                                                  |
| Execução         | Agente de IA (Claude Code) com o servidor MCP do Chrome DevTools, a pedido do Marcus |
| Escopo           | US-001 a US-016, 60 critérios                                                        |
| Commit testado   | `309f0bd` (`main`, release 0.5.1)                                                    |
| Data da execução | 2026-11-29                                                                           |
| Revalidação      | 2026-11-30, na branch `fix/revisao-use-cases`, com `@supabase/supabase-js` 2.119.2   |

---

## 2. Ambiente e método

| Item      | Valor                                                                                                          |
| :-------- | :------------------------------------------------------------------------------------------------------------- |
| Aplicação | `npm run dev` em `http://localhost:3000`; o bug do F5 também foi conferido no build de produção (`next start`) |
| Banco     | Supabase local (`supabase start`), migrations aplicadas                                                        |
| Navegador | Chrome controlado pelo MCP do Chrome DevTools, um contexto isolado por usuário                                 |
| Usuários  | A e B, criados pela tela de cadastro e apagados no fim                                                         |

Cada critério foi exercitado pela interface, como um usuário faria. O resultado foi conferido de três
formas, conforme o caso:

- **Tela:** árvore de acessibilidade (snapshot), alertas e toasts.
- **Rede:** as chamadas ao Supabase (por exemplo, nenhuma chamada ao Auth na senha curta).
- **Banco:** consulta direta ao Postgres local depois de cada gravação.

O isolamento (US-005) foi testado com o token da usuária B chamando a API REST do Supabase direto do
navegador, tentando ler, alterar e apagar dados da A.

---

## 3. Resultado por critério

Legenda: ✅ passou · ⚠️ passou em parte · ❌ falhou · ⏭️ não testado.

| US     | Critérios       | Resultado | Evidência                                                                                                       |
| :----- | :-------------- | :-------- | :-------------------------------------------------------------------------------------------------------------- |
| US-001 | 001.01 a 001.04 | ✅        | Perfil gravado no banco; "E-mail já cadastrado"; senha de 5 caracteres barrada sem chamada ao Auth              |
| US-002 | 002.01, 002.02  | ✅        | Mesma mensagem para senha errada e e-mail inexistente                                                           |
| US-002 | 002.03, 002.04  | ⏭️        | Confirmação de e-mail desligada no ambiente local; limite de tentativas não provocado. Cobertos por unidade     |
| US-003 | 003.01          | ❌        | Campos abriam vazios: a tela não lia o perfil (BUG-06 da iteração 1). Corrigido nesta branch: UC-02, Seção 5    |
| US-003 | 003.02, 003.03  | ✅        | Alteração gravada; senha antiga recusada e nova aceita no login                                                 |
| US-003 | 003.04          | ⚠️        | O aviso aparece, mas depois de chamar `/auth/v1/user` (erro `same_password`); o critério diz "sem chamar a API" |
| US-004 | 004.01 a 004.04 | ✅        | Cascata conferida no banco (users, profiles, categories, transactions = 0); RPC sem token → 401                 |
| US-005 | 005.01 a 005.04 | ✅        | Leituras vazias, PATCH/DELETE com 0 linhas, INSERT com `user_id` alheio → 403 (`42501`); banco intacto          |
| US-006 | 006.01 a 006.03 | ✅        | Duplicata → "Categoria já existe" (23505)                                                                       |
| US-007 | 007.01 a 007.03 | ✅        | Aviso de lista vazia; tipo traduzido                                                                            |
| US-008 | 008.01 a 008.03 | ✅        | Diálogo explica que as transações também mudam de tipo                                                          |
| US-009 | 009.01 a 009.06 | ✅        | "(deletada)" nas transações, some do dropdown, restauração funciona                                             |
| US-010 | 010.01 a 010.04 | ✅        | `3.500,50` gravado como 3500.50; zero e "abc" bloqueados                                                        |
| US-011 | 011.02, 011.03  | ✅        | Soma no dashboard; B não vê nada de A                                                                           |
| US-011 | 011.01          | ⏭️        | Só 1 registro; listagem com muitos itens não testada                                                            |
| US-012 | 012.01, 012.02  | ✅        | Entradas → R$ 0,00 depois da exclusão                                                                           |
| US-013 | 013.01 a 013.04 | ✅        | Negativo e vazio bloqueados                                                                                     |
| US-014 | 014.02, 014.03  | ✅        | Saídas e saldo corretos                                                                                         |
| US-014 | 014.01          | ⏭️        | Só 2 registros                                                                                                  |
| US-015 | 015.01, 015.02  | ✅        | Saldo de R$ 3.160,60 para R$ 3.250,50                                                                           |
| US-016 | 016.01 a 016.04 | ✅        | Totais e gráficos batem; sem NaN; falha de rede simulada mostra mensagem de erro                                |

**Total:** 51 critérios passaram, 1 passou em parte, 1 falhou e 4 não foram testados. A US-009 foi
contada com os IDs corrigidos (Seção 4). Os 3 critérios restantes eram duplicatas ou já citavam a
rota removida.

---

## 4. Divergências da documentação

- **US-004 e CA-005.04** citavam a rota `/api/deleteAccount`, removida na #75. Passaram a descrever a
  RPC `delete_own_account()`.
- **US-009** tinha dois critérios com o ID CA-009.02 (o segundo era a restauração, chamada de CA-009.05
  no Gherkin). A restauração virou CA-009.06, e o CA-009.03 (contagem de usos) entrou na tabela.
- **US-005** dizia que CA-005.02 e CA-005.03 nunca foram exercitadas; são cobertas pelo
  `rls.test.js` desde a #30.

---

## 5. Defeitos e correções

| ID    | Defeito                                                                                                                                                                  | Correção                                                                                                                   | Teste                                                 |
| :---- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------- | :---------------------------------------------------- |
| UC-01 | Abrir rota privada pela URL ou dar F5 levava ao `/dashboard`: uma busca de perfil descartada baixava o `loading` com `user=null`, e o `withAuth` mandava para o `/login` | O `loading` só cai junto com o estado final do usuário (`AuthContext`)                                                     | `tests/regression/authcontext-loading-race.test.js`   |
| UC-02 | CA-003.01: Configurações abria com os campos vazios                                                                                                                      | A tela lê o perfil, abre preenchida (sem a senha), "Salvar" só liga quando algo muda e só os campos alterados são enviados | `tests/e2e/us-003-perfil.spec.js`                     |
| UC-03 | Não havia como apagar o telefone: campo vazio era "não alterar"                                                                                                          | Telefone vazio grava `null`; nome, data e telefone passam pelos validadores antes da troca de senha                        | `tests/unit/profileService.test.js`, spec da US-003   |
| UC-04 | Erros dos formulários de categoria e transação sem `aria-invalid` e sem ligação com o campo                                                                              | `Input` e `Dropdown` marcam `aria-invalid`; cada mensagem tem `id` e o campo aponta para ela com `aria-describedby`        | Verificado na árvore de acessibilidade; auditoria axe |
| UC-05 | Edição de transação mostrava `250` para R$ 250,00 e `89,9` para R$ 89,90                                                                                                 | `formatAmountInput` em `src/lib/utils/format.js`                                                                           | `tests/regression/amount-edit-format.test.js`         |
| UC-06 | Depois de salvar um nome com espaço na frente, a inicial do avatar sumia                                                                                                 | O `AuthContext` guarda o nome aparado, como o service grava                                                                | Verificado no navegador                               |

Sobre o UC-01: a corrida aparece no `next dev`, onde o Strict Mode roda os efeitos duas vezes, e foi
intermitente na revalidação de 2026-11-30. No build de produção não se reproduziu, mas o defeito está
no código e depende só da ordem em que as buscas terminam. Por isso o teste usa o React de verdade em
jsdom e não o E2E ([tooling-decisions.md](../../decisoes/ferramentas.md) §32).

Em aberto: **CA-003.04**. O critério pede o aviso "sem chamar a API", o que só é possível se a tela
pedir a senha atual. A decisão (mudar o texto ou o produto) ficou para depois.

---

## 6. Revalidação (2026-11-30)

| Suíte                               | Resultado                                                  |
| :---------------------------------- | :--------------------------------------------------------- |
| Unidade (`npm test`)                | 247/247                                                    |
| Integração pg-mem                   | 27/27                                                      |
| Integração Supabase local           | 36/36                                                      |
| Regressão                           | 94/94; o teste da corrida falha com o `AuthContext` antigo |
| E2E (Playwright, build de produção) | 20/20, incluindo a auditoria WCAG de `/settings`           |
| ESLint, Prettier, `check-agents`    | Sem erros                                                  |

No navegador: 5 recargas seguidas de `/transactions`, `/categories` e `/settings` ficaram na rota;
Configurações abre preenchida, "Salvar" liga e desliga conforme a edição, e o telefone apagado vira
`null` no banco.
