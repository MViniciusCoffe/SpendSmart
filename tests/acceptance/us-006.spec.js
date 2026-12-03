// US-006 — Criar categoria.
const { test, expect } = require("@playwright/test")
const { contaDaSpec, criarCategoria, irPara, toast } = require("./support/demo")

contaDaSpec("us006", { nome: "Elisa Demo" })

test("CA-006.01 — categoria com nome, tipo, descrição e cor aparece na listagem", async ({
  page
}) => {
  await criarCategoria(page, {
    nome: "Mercado",
    tipo: "expense",
    cor: "#22c55e",
    descricao: "Compras do mês"
  })

  await page.getByRole("tab", { name: "Excluir" }).click()
  await page.getByLabel("Selecionar Categoria").selectOption({ label: "Mercado" })
  const detalhes = page.getByRole("heading", { name: "Detalhes da Categoria" }).locator("..")
  await expect(detalhes).toContainText("Despesa")
  await expect(detalhes).toContainText("Compras do mês")
  // A cor é gravada em maiúsculas
  await expect(detalhes).toContainText(/#22c55e/i)
})

test("CA-006.02 — sem nome o formulário não envia e marca o campo", async ({ page }) => {
  const envios = []
  page.on("request", req => {
    if (req.method() === "POST" && req.url().includes("/rest/v1/categories")) envios.push(req)
  })

  await irPara(page, "/categories", "Categorias")
  await page.getByRole("button", { name: "Salvar Categoria" }).click()

  const nome = page.getByLabel("Nome *")
  await expect(page.getByText("Nome é obrigatório")).toBeVisible()
  await expect(nome).toHaveAttribute("aria-invalid", "true")
  await expect(nome).toHaveAccessibleDescription("Nome é obrigatório")
  expect(envios).toHaveLength(0)
})

test("CA-006.03 — mesmo nome e tipo mostram que a categoria já existe", async ({ page }) => {
  await irPara(page, "/categories", "Categorias")
  await page.getByLabel("Nome *").fill("Mercado")
  await page.getByLabel("Tipo *").selectOption("expense")
  await page.getByRole("button", { name: "Salvar Categoria" }).click()
  await toast(page, "Categoria já existe. Escolha outro nome.")
})
