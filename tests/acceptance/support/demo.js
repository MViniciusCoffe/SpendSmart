// Ações dos testes de aceitação da demonstração. Diferente de tests/e2e/, aqui nada usa a chave
// secreta: o mesmo teste roda no local, na Preview e em produção. Cada spec cadastra uma conta pela
// tela, guarda a sessão e se exclui pela tela no fim (a própria US-004).
//
// O Supabase hospedado limita cadastros e logins (30 a cada 5 minutos por IP). Por isso cada spec usa
// uma conta só, reaproveitando a sessão salva entre os testes do arquivo.
const fs = require("fs")
const path = require("path")
const { test, expect } = require("@playwright/test")
const { PASSWORD, appAlerts, register, login } = require("../../e2e/support/pages")

const RAIZ = path.resolve(__dirname, "../../..")
const SESSOES = path.join(RAIZ, "test-results", "demo-sessoes")
const PENDENTES = path.join(RAIZ, "test-results", "demo-contas-pendentes.txt")
const RUN_ID = process.env.DEMO_RUN_ID

// example.com é reservado para exemplos: nenhum e-mail chega a ninguém
const emailDemo = rotulo => `demo-${RUN_ID}-${rotulo}@example.com`

// Contexto novo com as mesmas opções do config (endereço, idioma e fuso). Começa sem sessão: o
// browser.newContext() herdaria o storageState do test.use, que no cadastro ainda não existe
const novoContexto = (browser, extra = {}) =>
  browser.newContext({
    baseURL: process.env.DEMO_BASE_URL,
    locale: "pt-BR",
    timezoneId: "America/Fortaleza",
    storageState: { cookies: [], origins: [] },
    ...extra
  })

const toast = (page, texto) => expect(page.getByText(texto).last()).toBeVisible()

async function irPara(page, rota, titulo) {
  await page.goto(rota)
  await expect(page.getByRole("heading", { name: titulo, exact: true })).toBeVisible()
}

async function cadastrar(browser, conta) {
  const contexto = await novoContexto(browser)
  const page = await contexto.newPage()
  await register(page, conta)
  await expect(page).toHaveURL(/\/dashboard$/)
  fs.mkdirSync(SESSOES, { recursive: true })
  await contexto.storageState({ path: conta.sessao })
  await contexto.close()
}

async function excluirPelaTela(page) {
  await irPara(page, "/settings", "Configurações")
  await page.getByRole("button", { name: "Excluir Conta" }).click()
  await page.getByRole("button", { name: "Excluir Minha Conta" }).click()
  await toast(page, "Conta excluída com sucesso.")
  await expect(page).toHaveURL(/\/login$/)
}

// Limpeza do afterAll: usa a sessão salva; se ela não valer mais, entra com a senha atual da conta.
// Se nada der certo, anota o e-mail para limpar depois, em vez de esconder a sobra.
async function limparConta(browser, conta) {
  if (conta.excluida) return
  const contexto = await novoContexto(browser, { storageState: conta.sessao })
  const page = await contexto.newPage()
  try {
    await page.goto("/settings")
    const configuracoes = page.getByRole("heading", { name: "Configurações", exact: true })
    const entrar = page.getByRole("button", { name: "Entrar" })
    await expect(configuracoes.or(entrar)).toBeVisible()
    if (await entrar.isVisible()) {
      await login(page, conta)
      await expect(page).toHaveURL(/\/dashboard$/)
    }
    await excluirPelaTela(page)
    conta.excluida = true
  } catch (erro) {
    fs.mkdirSync(path.dirname(PENDENTES), { recursive: true })
    fs.appendFileSync(PENDENTES, `${conta.email}\t${process.env.DEMO_BASE_URL}\n`)
    console.warn(`Conta de demonstração não excluída: ${conta.email} (${erro.message})`)
  } finally {
    await contexto.close()
  }
}

/**
 * Prepara a conta de uma spec: cadastro pela tela antes dos testes, sessão salva para todos os testes
 * do arquivo (que rodam em série, na ordem escrita) e exclusão pela tela no fim.
 */
function contaDaSpec(rotulo, { nome = "Pessoa Demo" } = {}) {
  const conta = {
    name: nome,
    email: emailDemo(rotulo),
    password: PASSWORD,
    sessao: path.join(SESSOES, `${RUN_ID}-${rotulo}.json`)
  }
  test.describe.configure({ mode: "serial" })
  test.use({ storageState: conta.sessao })
  test.beforeAll(async ({ browser }) => cadastrar(browser, conta))
  test.afterAll(async ({ browser }) => limparConta(browser, conta))
  return conta
}

// Conta extra para conferir isolamento (outra pessoa não vê os dados da primeira)
async function outraConta(browser, rotulo) {
  const conta = {
    name: "Outra Pessoa",
    email: emailDemo(rotulo),
    password: PASSWORD,
    sessao: path.join(SESSOES, `${RUN_ID}-${rotulo}.json`)
  }
  await cadastrar(browser, conta)
  return conta
}

async function criarCategoria(page, { nome, tipo = "expense", cor, descricao }) {
  await irPara(page, "/categories", "Categorias")
  await page.getByLabel("Nome *").fill(nome)
  await page.getByLabel("Tipo *").selectOption(tipo)
  if (cor) await page.getByLabel("Cor").fill(cor)
  if (descricao) await page.getByLabel("Descrição").fill(descricao)
  await page.getByRole("button", { name: "Salvar Categoria" }).click()
  await toast(page, "Categoria adicionada com sucesso")
}

async function abrirNovaTransacao(page) {
  await irPara(page, "/transactions", "Transações")
  await page.getByRole("tab", { name: "Adicionar Transação" }).click()
}

async function preencherTransacao(
  page,
  { tipo, categoria, valor, titulo, data = "2026-11-20", pagamento = "pix" }
) {
  await page.getByLabel("Tipo *").selectOption(tipo)
  if (categoria) await page.getByLabel("Categoria *").selectOption({ label: categoria })
  await page.getByLabel("Valor *").fill(valor)
  await page.getByLabel("Data *").fill(data)
  await page.getByLabel("Título *").fill(titulo)
  await page.getByLabel("Forma de Pagamento").selectOption(pagamento)
}

async function criarTransacao(page, dados) {
  await abrirNovaTransacao(page)
  await preencherTransacao(page, dados)
  await page.getByRole("button", { name: "Salvar Transação" }).click()
  await toast(page, "Transação adicionada com sucesso")
}

// Cartão da tabela de "Despesas" ou "Receitas": o mais interno que tem o título e a tabela. Cada um
// tem os próprios botões Editar e Excluir.
const tabela = (page, titulo) =>
  page
    .locator("div")
    .filter({ has: page.getByRole("heading", { name: titulo, exact: true }) })
    .filter({ has: page.getByRole("grid") })
    .last()

// Seleciona a linha pelo título e exclui pelo botão da tabela, confirmando no diálogo
async function excluirTransacao(page, titulo, { tipo }) {
  await irPara(page, "/transactions", "Transações")
  const cartaoDaTabela = tabela(page, tipo === "income" ? "Receitas" : "Despesas")
  await cartaoDaTabela.getByRole("gridcell", { name: titulo, exact: true }).click()
  await cartaoDaTabela.getByRole("button", { name: "Excluir", exact: true }).click()
  await page.getByRole("dialog").getByRole("button", { name: "Excluir", exact: true }).click()
  await toast(page, "Transação excluída com sucesso")
}

// Cartão do resumo do dashboard ("Saldo Atual", "Total de Receitas", "Total de Despesas")
const cartao = (page, titulo) => page.getByRole("heading", { name: titulo }).locator("..")

async function abrirDashboard(page) {
  await irPara(page, "/dashboard", "Dashboard")
  await expect(page.getByLabel("Carregando dashboard")).toHaveCount(0)
}

// Escapa todo caractere com significado em regex (o mesmo conjunto do RegExp.escape), para o texto
// valer literalmente dentro do padrão
const escaparRegex = texto => texto.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")

// R$ com o espaço especial (NBSP) do Intl
const reais = texto => new RegExp(`R\\$\\s*${escaparRegex(texto)}`)

module.exports = {
  PASSWORD,
  appAlerts,
  login,
  toast,
  irPara,
  contaDaSpec,
  outraConta,
  novoContexto,
  emailDemo,
  excluirPelaTela,
  limparConta,
  criarCategoria,
  abrirNovaTransacao,
  preencherTransacao,
  criarTransacao,
  excluirTransacao,
  abrirDashboard,
  cartao,
  escaparRegex,
  reais
}
