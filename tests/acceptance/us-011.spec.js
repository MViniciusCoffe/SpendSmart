// US-011 — Listar receitas.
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

contaDaSpec("us011", { nome: "João Demo" })

const RECEITAS = [
  { titulo: "Projeto do site", valor: "1000,00" },
  { titulo: "Consultoria", valor: "250,50" },
  { titulo: "Venda de livro", valor: "49,50" }
]

test("CA-011.01 — todas as receitas cadastradas aparecem", async ({ page }) => {
  await criarCategoria(page, { nome: "Freelance", tipo: "income" })
  for (const { titulo, valor } of RECEITAS) {
    await criarTransacao(page, { tipo: "income", categoria: "Freelance", valor, titulo })
  }

  await irPara(page, "/transactions", "Transações")
  await expect(page.getByText("Receitas: 3")).toBeVisible()
  for (const { titulo } of RECEITAS) {
    await expect(page.getByRole("row", { name: new RegExp(escaparRegex(titulo)) })).toBeVisible()
  }
})

test("CA-011.02 — as receitas somam no total de receitas do dashboard", async ({ page }) => {
  await abrirDashboard(page)
  // 1000,00 + 250,50 + 49,50
  await expect(cartao(page, "Total de Receitas")).toContainText(reais("1.300,00"))
})

test("CA-011.03 — outra conta não vê nenhuma dessas receitas", async ({ browser }) => {
  const outra = await outraConta(browser, "us011-outra")
  const contexto = await novoContexto(browser, { storageState: outra.sessao })
  const page = await contexto.newPage()
  try {
    await irPara(page, "/transactions", "Transações")
    await expect(page.getByText("Receitas: 0")).toBeVisible()
    await expect(page.getByText("Sem receitas ainda")).toBeVisible()
    for (const { titulo } of RECEITAS) await expect(page.getByText(titulo)).toHaveCount(0)
  } finally {
    await contexto.close()
    await limparConta(browser, outra)
  }
})
