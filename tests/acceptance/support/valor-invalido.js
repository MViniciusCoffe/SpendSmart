// Valores que o formulário de transação recusa antes de enviar (US-010 e US-013)
const { expect } = require("@playwright/test")
const { abrirNovaTransacao, appAlerts, preencherTransacao } = require("./demo")

async function conferirValoresRecusados(page, { tipo, categoria, casos }) {
  const envios = []
  page.on("request", req => {
    if (req.method() === "POST" && req.url().includes("/rest/v1/transactions")) envios.push(req)
  })

  await abrirNovaTransacao(page)
  await preencherTransacao(page, { tipo, categoria, valor: "", titulo: "Tentativa inválida" })
  const valor = page.getByLabel("Valor *")

  for (const { texto, erro } of casos) {
    await valor.fill(texto)
    await page.getByRole("button", { name: "Salvar Transação" }).click()
    await expect(page.getByText(erro)).toBeVisible()
    await expect(valor).toHaveAttribute("aria-invalid", "true")
    await expect(valor).toHaveAccessibleDescription(erro)
    await expect(appAlerts(page)).toContainText("Por favor, corrija os erros acima antes de enviar")
  }
  expect(envios).toHaveLength(0)
}

module.exports = { conferirValoresRecusados }
