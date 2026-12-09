// Catálogo dos use cases da demonstração (npm run demo). Cada US tem uma spec com o mesmo número em
// tests/acceptance/, e cada teste começa pelo ID do critério de docs/produto/user-stories.md, então o
// relatório mostra exatamente o que foi verificado. `fora` lista os critérios que não rodam no
// navegador e diz onde eles são cobertos.

const USE_CASES = [
  {
    id: "US-001",
    titulo: "Criar conta",
    descricao:
      "Cadastra uma conta pela tela, tenta o mesmo e-mail de novo e uma senha curta (barrada antes de chamar o Auth).",
    criterios: ["CA-001.01", "CA-001.02", "CA-001.03", "CA-001.04"]
  },
  {
    id: "US-002",
    titulo: "Entrar na conta",
    descricao:
      "Entra com a senha certa e confere que senha errada e e-mail inexistente dão a mesma mensagem.",
    criterios: ["CA-002.01", "CA-002.02"],
    fora: [
      {
        id: "CA-002.03",
        motivo:
          "A confirmação de e-mail está desligada nos três ambientes (docs/desenvolvimento/ambientes.md)",
        cobertura: "tests/unit/authServices.test.js"
      },
      {
        id: "CA-002.04",
        motivo: "Provocar o limite de tentativas bloquearia o IP da apresentação",
        cobertura: "tests/unit/authServices.test.js"
      }
    ]
  },
  {
    id: "US-003",
    titulo: "Ver e editar meu perfil",
    descricao:
      "Abre Configurações já preenchida, altera o nome, troca a senha e entra de novo com a senha nova.",
    criterios: ["CA-003.01", "CA-003.02", "CA-003.03"],
    fora: [
      {
        id: "CA-003.04",
        motivo: 'O texto pede o aviso "sem chamar a API"; a regra ainda está em discussão',
        cobertura: "tests/unit/profileService.test.js (mensagem same_password)"
      }
    ]
  },
  {
    id: "US-004",
    titulo: "Excluir minha conta",
    descricao:
      "Exclui a conta pela tela com confirmação e confere que a área logada e o login deixam de aceitá-la.",
    criterios: ["CA-004.01", "CA-004.02", "CA-004.04"],
    fora: [
      {
        id: "CA-004.03",
        motivo: "É uma chamada direta à RPC sem token, sem tela",
        cobertura: "tests/integration/supabase/account.test.js"
      }
    ]
  },
  {
    id: "US-005",
    titulo: "Acesso restrito às minhas informações",
    descricao:
      "Visitante sem sessão que abre qualquer rota privada pela URL é mandado para o login.",
    criterios: ["CA-005.01"],
    fora: [
      {
        id: "CA-005.02",
        motivo: "Exige chamar a API do Supabase com o token de outro usuário",
        cobertura: "tests/integration/supabase/rls.test.js"
      },
      {
        id: "CA-005.03",
        motivo: "Exige chamar a API do Supabase com o token de outro usuário",
        cobertura: "tests/integration/supabase/rls.test.js"
      },
      {
        id: "CA-005.04",
        motivo: "É uma chamada direta à RPC sem token, sem tela",
        cobertura: "tests/integration/supabase/account.test.js"
      }
    ]
  },
  {
    id: "US-006",
    titulo: "Criar categoria",
    descricao:
      "Cria uma categoria com cor e descrição, tenta salvar sem nome e tenta repetir uma categoria existente.",
    criterios: ["CA-006.01", "CA-006.02", "CA-006.03"]
  },
  {
    id: "US-007",
    titulo: "Listar categorias",
    descricao:
      "Conta nova vê o aviso de lista vazia; depois de criar, vê só as próprias categorias, com o tipo em português.",
    criterios: ["CA-007.01", "CA-007.02", "CA-007.03"]
  },
  {
    id: "US-008",
    titulo: "Alterar categoria",
    descricao:
      "Renomeia uma categoria, tenta colidir com outra e muda o tipo de uma categoria em uso (a tela explica o impacto).",
    criterios: ["CA-008.01", "CA-008.02", "CA-008.03"]
  },
  {
    id: "US-009",
    titulo: "Excluir categoria",
    descricao:
      "Exclui categorias com e sem transações, confere a contagem de usos, o rótulo (deletada) no histórico e a restauração.",
    criterios: ["CA-009.01", "CA-009.02", "CA-009.03", "CA-009.04", "CA-009.05", "CA-009.06"]
  },
  {
    id: "US-010",
    titulo: "Registrar receita",
    descricao:
      "Registra uma receita, tenta valor vazio, texto e zero, e confere o detalhe e as duas casas decimais.",
    criterios: ["CA-010.01", "CA-010.02", "CA-010.03", "CA-010.04"]
  },
  {
    id: "US-011",
    titulo: "Listar receitas",
    descricao:
      "Várias receitas aparecem na lista e somam no total de receitas; outra conta não vê nenhuma delas.",
    criterios: ["CA-011.01", "CA-011.02", "CA-011.03"]
  },
  {
    id: "US-012",
    titulo: "Excluir receita",
    descricao: "Exclui uma receita com confirmação e o total de receitas do dashboard diminui.",
    criterios: ["CA-012.01", "CA-012.02"]
  },
  {
    id: "US-013",
    titulo: "Registrar despesa",
    descricao:
      "Registra uma despesa, tenta valor vazio, texto e negativo, e confere o detalhe e a formatação em real.",
    criterios: ["CA-013.01", "CA-013.02", "CA-013.03", "CA-013.04"]
  },
  {
    id: "US-014",
    titulo: "Listar despesas",
    descricao:
      "Várias despesas aparecem na lista e entram no total de despesas e no saldo; outra conta não vê nenhuma.",
    criterios: ["CA-014.01", "CA-014.02", "CA-014.03"]
  },
  {
    id: "US-015",
    titulo: "Excluir despesa",
    descricao: "Exclui uma despesa com confirmação e o saldo do dashboard aumenta.",
    criterios: ["CA-015.01", "CA-015.02"]
  },
  {
    id: "US-016",
    titulo: "Consultar o dashboard",
    descricao:
      "Dashboard vazio sem NaN, totais em real, legenda dos gráficos com os valores por categoria e mensagem quando o banco falha.",
    criterios: ["CA-016.01", "CA-016.02", "CA-016.03", "CA-016.04"]
  }
]

module.exports = { USE_CASES }
