// US-012 — Excluir receita.
const { test, expect } = require("@playwright/test")
const {
  abrirDashboard,
  cartao,
  contaDaSpec,
  criarCategoria,
  criarTransacao,
  excluirTransacao,
  reais
} = require("./support/demo")

contaDaSpec("us012", { nome: "Kátia Demo" })

test("CA-012.01 — a receita excluída sai da listagem", async ({ page }) => {
  await criarCategoria(page, { nome: "Salário", tipo: "income" })
  await criarTransacao(page, {
    tipo: "income",
    categoria: "Salário",
    valor: "2000,00",
    titulo: "Salário"
  })
  await criarTransacao(page, {
    tipo: "income",
    categoria: "Salário",
    valor: "500,00",
    titulo: "Bônus"
  })

  await abrirDashboard(page)
  await expect(cartao(page, "Total de Receitas")).toContainText(reais("2.500,00"))

  await excluirTransacao(page, "Bônus", { tipo: "income" })
  await expect(page.getByRole("row", { name: /Bônus/ })).toHaveCount(0)
  await expect(page.getByText("Receitas: 1")).toBeVisible()
})

test("CA-012.02 — o total de receitas do dashboard diminui", async ({ page }) => {
  await abrirDashboard(page)
  await expect(cartao(page, "Total de Receitas")).toContainText(reais("2.000,00"))
})
