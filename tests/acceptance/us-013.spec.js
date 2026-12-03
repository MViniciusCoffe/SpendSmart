// US-013 — Registrar despesa.
const { test, expect } = require("@playwright/test")
const {
  abrirDashboard,
  cartao,
  contaDaSpec,
  criarCategoria,
  criarTransacao,
  irPara,
  reais
} = require("./support/demo")
const { conferirValoresRecusados } = require("./support/valor-invalido")

contaDaSpec("us013", { nome: "Lucas Demo" })

test("CA-013.01 — despesa válida aparece na listagem", async ({ page }) => {
  await criarCategoria(page, { nome: "Farmácia" })
  await criarTransacao(page, {
    tipo: "expense",
    categoria: "Farmácia",
    valor: "87,40",
    titulo: "Remédio",
    data: "2026-11-18",
    pagamento: "debit_card"
  })

  const linha = page.getByRole("row", { name: /Remédio/ })
  await expect(linha).toContainText("Farmácia")
  await expect(linha).toContainText(reais("87,40"))
  await expect(linha).toContainText("18/11/2026")
  await expect(linha).toContainText("Cartão de Débito")
})

test("CA-013.02 — valor vazio, texto ou negativo é recusado sem enviar", async ({ page }) => {
  await conferirValoresRecusados(page, {
    tipo: "expense",
    categoria: "Farmácia",
    casos: [
      { texto: "", erro: "Valor é obrigatório" },
      { texto: "abc", erro: "Valor inválido" },
      { texto: "-10", erro: "Valor deve ser maior que 0" }
    ]
  })
})

test("CA-013.03 — o detalhe mostra a data e a forma de pagamento", async ({ page }) => {
  await irPara(page, "/transactions", "Transações")
  await page.getByRole("gridcell", { name: "Remédio", exact: true }).click()
  await page.getByRole("button", { name: "Editar", exact: true }).click()
  await expect(page.getByLabel("Data *")).toHaveValue("2026-11-18")
  await expect(page.getByLabel("Forma de Pagamento")).toHaveValue("debit_card")
})

test("CA-013.04 — 1234,5 aparece como R$ 1.234,50", async ({ page }) => {
  await criarTransacao(page, {
    tipo: "expense",
    categoria: "Farmácia",
    valor: "1234,5",
    titulo: "Aparelho de pressão"
  })
  await expect(page.getByRole("row", { name: /Aparelho de pressão/ })).toContainText(
    reais("1.234,50")
  )

  await abrirDashboard(page)
  // 87,40 + 1.234,50
  await expect(cartao(page, "Total de Despesas")).toContainText(reais("1.321,90"))
})
