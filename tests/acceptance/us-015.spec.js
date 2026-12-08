// US-015 — Excluir despesa.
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

contaDaSpec("us015", { nome: "Nuno Demo" })

test("CA-015.01 — a despesa excluída sai da listagem", async ({ page }) => {
  await criarCategoria(page, { nome: "Salário", tipo: "income" })
  await criarCategoria(page, { nome: "Contas da casa" })
  await criarTransacao(page, {
    tipo: "income",
    categoria: "Salário",
    valor: "1000,00",
    titulo: "Salário"
  })
  await criarTransacao(page, {
    tipo: "expense",
    categoria: "Contas da casa",
    valor: "150,00",
    titulo: "Luz"
  })
  await criarTransacao(page, {
    tipo: "expense",
    categoria: "Contas da casa",
    valor: "50,00",
    titulo: "Água"
  })

  await abrirDashboard(page)
  await expect(cartao(page, "Saldo Atual")).toContainText(reais("800,00"))

  await excluirTransacao(page, "Água", { tipo: "expense" })
  await expect(page.getByRole("row", { name: /Água/ })).toHaveCount(0)
  await expect(page.getByText("Despesas: 1")).toBeVisible()
})

test("CA-015.02 — o saldo do dashboard aumenta", async ({ page }) => {
  await abrirDashboard(page)
  // 1.000,00 - 150,00
  await expect(cartao(page, "Saldo Atual")).toContainText(reais("850,00"))
})
