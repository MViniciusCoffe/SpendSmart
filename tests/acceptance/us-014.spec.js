// US-014 — Listar despesas.
const { test, expect } = require("@playwright/test")
const {
  abrirDashboard,
  cartao,
  contaDaSpec,
  criarCategoria,
  criarTransacao,
  escaparRegex,
  irPara,
  limparConta,
  novoContexto,
  outraConta,
  reais
} = require("./support/demo")

contaDaSpec("us014", { nome: "Marina Demo" })

const DESPESAS = [
  { titulo: "Conta de luz", valor: "120,00" },
  { titulo: "Internet", valor: "80,00" }
]

test("CA-014.01 — todas as despesas cadastradas aparecem", async ({ page }) => {
  await criarCategoria(page, { nome: "Salário", tipo: "income" })
  await criarCategoria(page, { nome: "Contas da casa" })
  await criarTransacao(page, {
    tipo: "income",
    categoria: "Salário",
    valor: "1000,00",
    titulo: "Salário"
  })
  for (const { titulo, valor } of DESPESAS) {
    await criarTransacao(page, { tipo: "expense", categoria: "Contas da casa", valor, titulo })
  }

  await irPara(page, "/transactions", "Transações")
  await expect(page.getByText("Despesas: 2")).toBeVisible()
  for (const { titulo } of DESPESAS) {
    await expect(page.getByRole("row", { name: new RegExp(escaparRegex(titulo)) })).toBeVisible()
  }
})

test("CA-014.02 — as despesas entram no total de despesas e no saldo", async ({ page }) => {
  await abrirDashboard(page)
  await expect(cartao(page, "Total de Despesas")).toContainText(reais("200,00"))
  // 1.000,00 de receita - 200,00 de despesas
  await expect(cartao(page, "Saldo Atual")).toContainText(reais("800,00"))
})

test("CA-014.03 — outra conta não vê nenhuma dessas despesas", async ({ browser }) => {
  const outra = await outraConta(browser, "us014-outra")
  const contexto = await novoContexto(browser, { storageState: outra.sessao })
  const page = await contexto.newPage()
  try {
    await irPara(page, "/transactions", "Transações")
    await expect(page.getByText("Despesas: 0")).toBeVisible()
    await expect(page.getByText("Sem despesas ainda")).toBeVisible()
    for (const { titulo } of DESPESAS) await expect(page.getByText(titulo)).toHaveCount(0)
  } finally {
    await contexto.close()
    await limparConta(browser, outra)
  }
})
