// US-010 — Registrar receita.
const { test, expect } = require("@playwright/test")
const { contaDaSpec, criarCategoria, criarTransacao, irPara, reais } = require("./support/demo")
const { conferirValoresRecusados } = require("./support/valor-invalido")

contaDaSpec("us010", { nome: "Iara Demo" })

async function abrirDetalhe(page, titulo) {
  await irPara(page, "/transactions", "Transações")
  await page.getByRole("gridcell", { name: titulo, exact: true }).click()
  await page.getByRole("button", { name: "Editar", exact: true }).click()
  await expect(page.getByRole("tab", { name: "Atualizar Transação" })).toBeVisible()
}

test("CA-010.01 — receita válida aparece na listagem", async ({ page }) => {
  await criarCategoria(page, { nome: "Salário", tipo: "income" })
  await criarTransacao(page, {
    tipo: "income",
    categoria: "Salário",
    valor: "3500,50",
    titulo: "Salário de novembro",
    data: "2026-11-05",
    pagamento: "bank_transfer"
  })

  const linha = page.getByRole("row", { name: /Salário de novembro/ })
  await expect(linha).toContainText("Salário")
  await expect(linha).toContainText(reais("3.500,50"))
  await expect(linha).toContainText("05/11/2026")
  await expect(linha).toContainText("Transferência Bancária")
  await expect(page.getByText("Receitas: 1")).toBeVisible()
})

test("CA-010.02 — valor vazio, texto ou zero é recusado sem enviar", async ({ page }) => {
  await conferirValoresRecusados(page, {
    tipo: "income",
    categoria: "Salário",
    casos: [
      { texto: "", erro: "Valor é obrigatório" },
      { texto: "abc", erro: "Valor inválido" },
      { texto: "0", erro: "Valor deve ser maior que 0" }
    ]
  })
})

test("CA-010.03 — o detalhe mostra o título e a data preenchidos", async ({ page }) => {
  await abrirDetalhe(page, "Salário de novembro")
  await expect(page.getByLabel("Título *")).toHaveValue("Salário de novembro")
  await expect(page.getByLabel("Data *")).toHaveValue("2026-11-05")
})

test("CA-010.04 — o valor tem duas casas decimais e não é negativo", async ({ page }) => {
  await abrirDetalhe(page, "Salário de novembro")
  await expect(page.getByLabel("Valor *")).toHaveValue("3.500,50")

  await irPara(page, "/transactions", "Transações")
  const linha = page.getByRole("row", { name: /Salário de novembro/ })
  await expect(linha).toContainText(reais("3.500,50"))
  await expect(linha).not.toContainText("-")
})
