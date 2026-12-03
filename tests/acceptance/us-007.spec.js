// US-007 — Listar categorias. Começa com a conta nova, ainda sem nenhuma categoria.
const { test, expect } = require("@playwright/test")
const { contaDaSpec, criarCategoria, irPara } = require("./support/demo")

contaDaSpec("us007", { nome: "Fábio Demo" })

test("CA-007.02 — conta sem categorias vê o aviso de lista vazia", async ({ page }) => {
  await irPara(page, "/categories", "Categorias")
  await page.getByRole("tab", { name: "Editar" }).click()
  await expect(page.getByText("Você ainda não tem categorias.")).toBeVisible()
})

test("CA-007.01 e CA-007.03 — lista só as categorias da conta, com o tipo em português", async ({
  page
}) => {
  await criarCategoria(page, { nome: "Salário", tipo: "income" })
  await criarCategoria(page, { nome: "Aluguel", tipo: "expense" })

  await page.getByRole("tab", { name: "Excluir" }).click()
  const seletor = page.getByLabel("Selecionar Categoria")
  // A conta é nova: as opções são exatamente as duas criadas, em ordem alfabética
  await expect(seletor.locator("option:not([disabled])")).toHaveText(["Aluguel", "Salário"])

  const detalhes = page.getByRole("heading", { name: "Detalhes da Categoria" }).locator("..")
  await seletor.selectOption({ label: "Salário" })
  await expect(detalhes).toContainText("Tipo: Receita")
  await seletor.selectOption({ label: "Aluguel" })
  await expect(detalhes).toContainText("Tipo: Despesa")
})
