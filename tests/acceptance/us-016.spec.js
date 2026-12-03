// US-016 — Consultar o dashboard. Começa com a conta nova, ainda sem lançamentos.
const { test, expect } = require("@playwright/test")
const {
  abrirDashboard,
  cartao,
  contaDaSpec,
  criarCategoria,
  criarTransacao,
  reais
} = require("./support/demo")

contaDaSpec("us016", { nome: "Olga Demo" })

test("CA-016.03 — sem lançamentos o dashboard avisa que não há dados, sem NaN", async ({
  page
}) => {
  await abrirDashboard(page)
  for (const titulo of ["Saldo Atual", "Total de Receitas", "Total de Despesas"]) {
    await expect(cartao(page, titulo)).toContainText("Sem dados")
  }
  await expect(page.getByText("Sem dados de transações")).toBeVisible()
  await expect(page.locator("main")).not.toContainText("NaN")
})

test("CA-016.01 — saldo, receitas e despesas aparecem em real", async ({ page }) => {
  await criarCategoria(page, { nome: "Salário", tipo: "income", cor: "#22c55e" })
  await criarCategoria(page, { nome: "Mercado", cor: "#ef4444" })
  await criarCategoria(page, { nome: "Lazer", cor: "#3b82f6" })
  await criarTransacao(page, {
    tipo: "income",
    categoria: "Salário",
    valor: "3000,00",
    titulo: "Salário"
  })
  await criarTransacao(page, {
    tipo: "expense",
    categoria: "Mercado",
    valor: "450,00",
    titulo: "Compras"
  })
  await criarTransacao(page, {
    tipo: "expense",
    categoria: "Lazer",
    valor: "150,00",
    titulo: "Cinema"
  })

  await abrirDashboard(page)
  await expect(cartao(page, "Total de Receitas")).toContainText(reais("3.000,00"))
  await expect(cartao(page, "Total de Despesas")).toContainText(reais("600,00"))
  await expect(cartao(page, "Saldo Atual")).toContainText(reais("2.400,00"))
})

test("CA-016.02 — os gráficos por categoria mostram os valores reais", async ({ page }) => {
  await abrirDashboard(page)
  const despesas = cartao(page, "Despesas por Categoria")
  await expect(despesas.getByRole("listitem").filter({ hasText: "Mercado" })).toContainText(
    reais("450,00")
  )
  await expect(despesas.getByRole("listitem").filter({ hasText: "Lazer" })).toContainText(
    reais("150,00")
  )
  const receitas = cartao(page, "Receitas por Categoria")
  await expect(receitas.getByRole("listitem").filter({ hasText: "Salário" })).toContainText(
    reais("3.000,00")
  )
})

test("CA-016.04 — com o banco fora do ar aparece uma mensagem de erro", async ({ page }) => {
  // Simula a falha derrubando só as leituras de transações deste navegador
  await page.route("**/rest/v1/transactions**", rota => rota.abort())
  await page.goto("/dashboard")
  await expect(
    page.locator('[role="alert"]:not(#__next-route-announcer__)').filter({
      hasText: "Não foi possível carregar os dados do dashboard."
    })
  ).toBeVisible()
})
