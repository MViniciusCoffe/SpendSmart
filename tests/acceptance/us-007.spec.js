// US-007 — Listar categorias. A conta nova já vem com as duas categorias padrão (#116); a spec as
// exclui para ver o estado vazio e depois cria as próprias.
const { test, expect } = require("@playwright/test")
const { contaDaSpec, criarCategoria, irPara, toast } = require("./support/demo")

contaDaSpec("us007", { nome: "Fábio Demo" })

const PADRAO = ["Despesas gerais", "Receitas gerais"]

async function abaExcluir(page) {
  await irPara(page, "/categories", "Categorias")
  await page.getByRole("tab", { name: "Excluir" }).click()
}

const opcoes = page => page.getByLabel("Selecionar Categoria").locator("option:not([disabled])")

test("CA-007.04 — conta nova já vem com uma categoria de receita e uma de despesa", async ({
  page
}) => {
  await abaExcluir(page)
  await expect(opcoes(page)).toHaveText(PADRAO)
})

test("CA-007.02 — conta sem categorias vê o aviso de lista vazia", async ({ page }) => {
  // As categorias padrão são excluídas como qualquer outra
  for (const nome of PADRAO) {
    await abaExcluir(page)
    await page.getByLabel("Selecionar Categoria").selectOption({ label: nome })
    await page.getByRole("button", { name: "Excluir Categoria" }).click()
    await toast(page, "Categoria excluída com sucesso")
  }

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
  // As padrão foram excluídas: as opções são exatamente as duas criadas, em ordem alfabética
  await expect(opcoes(page)).toHaveText(["Aluguel", "Salário"])

  const detalhes = page.getByRole("heading", { name: "Detalhes da Categoria" }).locator("..")
  await seletor.selectOption({ label: "Salário" })
  await expect(detalhes).toContainText("Tipo: Receita")
  await seletor.selectOption({ label: "Aluguel" })
  await expect(detalhes).toContainText("Tipo: Despesa")
})
