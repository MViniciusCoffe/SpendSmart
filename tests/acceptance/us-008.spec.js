// US-008 — Alterar categoria. A conta nova já tem as duas categorias padrão (#116).
const { test, expect } = require("@playwright/test")
const { contaDaSpec, criarCategoria, criarTransacao, irPara, toast } = require("./support/demo")

contaDaSpec("us008", { nome: "Gabi Demo" })

async function editar(page, atual) {
  await irPara(page, "/categories", "Categorias")
  await page.getByRole("tab", { name: "Editar" }).click()
  await page.getByLabel("Selecionar Categoria").selectOption({ label: atual })
  await expect(page.getByLabel("Nome *")).toHaveValue(atual)
}

test("CA-008.01 — o nome alterado é gravado", async ({ page }) => {
  await criarCategoria(page, { nome: "Lazer" })
  await criarCategoria(page, { nome: "Cinema" })

  await editar(page, "Lazer")
  await page.getByLabel("Nome *").fill("Lazer e Cultura")
  await page.getByRole("button", { name: "Atualizar Categoria" }).click()
  await toast(page, "Categoria atualizada com sucesso")

  await page.reload()
  await page.getByRole("tab", { name: "Editar" }).click()
  // Com as duas categorias padrão da conta nova (#116)
  await expect(
    page.getByLabel("Selecionar Categoria").locator("option:not([disabled])")
  ).toHaveText(["Cinema", "Despesas gerais", "Lazer e Cultura", "Receitas gerais"])
})

test("CA-008.02 — renomear para o nome de outra categoria do mesmo tipo é recusado", async ({
  page
}) => {
  await editar(page, "Cinema")
  await page.getByLabel("Nome *").fill("Lazer e Cultura")
  await page.getByRole("button", { name: "Atualizar Categoria" }).click()
  await toast(page, "Já existe outra categoria com este nome.")
})

test("CA-008.03 — mudar o tipo de categoria em uso explica o impacto antes de salvar", async ({
  page
}) => {
  await criarTransacao(page, {
    tipo: "expense",
    categoria: "Cinema",
    valor: "40,00",
    titulo: "Ingresso"
  })

  await editar(page, "Cinema")
  await page.getByLabel("Tipo *").selectOption("income")
  await page.getByRole("button", { name: "Atualizar Categoria" }).click()

  const dialogo = page.getByRole("dialog")
  await expect(dialogo).toContainText("Mudar tipo da categoria?")
  await expect(dialogo).toContainText("Esta categoria tem 1 transação")
  await dialogo.getByRole("button", { name: "Mudar categoria e transações" }).click()
  await toast(page, "Categoria atualizada com sucesso")

  // A transação acompanhou a categoria: agora está na tabela de receitas
  await irPara(page, "/transactions", "Transações")
  await expect(page.getByRole("heading", { name: "Receitas", exact: true })).toBeVisible()
  await expect(page.getByRole("row", { name: /Ingresso/ })).toBeVisible()
  await expect(page.getByText("Receitas: 1")).toBeVisible()
  await expect(page.getByText("Despesas: 0")).toBeVisible()
})
