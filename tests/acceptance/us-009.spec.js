// US-009 — Excluir categoria (soft delete). "Padaria" não tem transações; "Farmácia" tem uma. A conta
// também tem as duas categorias padrão (#116), que continuam na lista.
const { test, expect } = require("@playwright/test")
const {
  abrirNovaTransacao,
  contaDaSpec,
  criarCategoria,
  criarTransacao,
  irPara,
  toast
} = require("./support/demo")

contaDaSpec("us009", { nome: "Heitor Demo" })

async function abaExcluir(page) {
  await irPara(page, "/categories", "Categorias")
  await page.getByRole("tab", { name: "Excluir" }).click()
}

const opcoes = page => page.getByLabel("Selecionar Categoria").locator("option:not([disabled])")
const detalhes = page => page.getByRole("heading", { name: "Detalhes da Categoria" }).locator("..")

test("CA-009.01 — categoria sem transações é excluída e some da listagem", async ({ page }) => {
  await criarCategoria(page, { nome: "Padaria" })
  await criarCategoria(page, { nome: "Farmácia" })
  await criarTransacao(page, {
    tipo: "expense",
    categoria: "Farmácia",
    valor: "30,00",
    titulo: "Remédio"
  })

  await abaExcluir(page)
  await page.getByLabel("Selecionar Categoria").selectOption({ label: "Padaria" })
  await expect(detalhes(page)).toContainText("Quantidade de usos: 0")
  await page.getByRole("button", { name: "Excluir Categoria" }).click()
  await toast(page, "Categoria excluída com sucesso")
  await expect(opcoes(page)).toHaveText(["Despesas gerais", "Farmácia", "Receitas gerais"])
})

test("CA-009.03 — a quantidade de usos é a das transações reais", async ({ page }) => {
  await abaExcluir(page)
  await page.getByLabel("Selecionar Categoria").selectOption({ label: "Farmácia" })
  await expect(detalhes(page)).toContainText("Quantidade de usos: 1")
})

test("CA-009.02 — categoria com transações é excluída depois de mostrar o impacto", async ({
  page
}) => {
  await abaExcluir(page)
  await page.getByLabel("Selecionar Categoria").selectOption({ label: "Farmácia" })
  await expect(detalhes(page)).toContainText("Quantidade de usos: 1")
  await page.getByRole("button", { name: "Excluir Categoria" }).click()

  const dialogo = page.getByRole("dialog")
  await expect(dialogo).toContainText("1 transação usa esta categoria.")
  await dialogo.getByRole("button", { name: "Excluir categoria" }).click()
  await toast(page, "Categoria excluída com sucesso")
  await expect(opcoes(page)).toHaveText(["Despesas gerais", "Receitas gerais"])
})

test("CA-009.04 — categoria excluída não aparece no formulário de nova transação", async ({
  page
}) => {
  await abrirNovaTransacao(page)
  await page.getByLabel("Tipo *").selectOption("expense")
  const categoria = page.getByLabel("Categoria *")
  // Só a despesa padrão sobrou
  await expect(categoria.locator("option", { hasText: "Despesas gerais" })).toHaveCount(1)
  await expect(categoria.locator("option", { hasText: "Farmácia" })).toHaveCount(0)
})

test("CA-009.05 — a transação antiga mostra a categoria como (deletada)", async ({ page }) => {
  await irPara(page, "/transactions", "Transações")
  await expect(page.getByRole("row", { name: /Remédio/ })).toContainText("Farmácia (deletada)")
})

test("CA-009.06 — categoria restaurada volta para a listagem", async ({ page }) => {
  await abaExcluir(page)
  await page
    .getByRole("listitem")
    .filter({ hasText: "Padaria" })
    .getByRole("button", { name: "Restaurar" })
    .click()
  await toast(page, "Categoria restaurada com sucesso")
  await expect(opcoes(page)).toHaveText(["Despesas gerais", "Padaria", "Receitas gerais"])
})
