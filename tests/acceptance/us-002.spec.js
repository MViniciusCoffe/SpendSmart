// US-002 — Entrar na conta.
const { test, expect } = require("@playwright/test")
const { appAlerts, contaDaSpec, emailDemo, login } = require("./support/demo")

const conta = contaDaSpec("us002", { nome: "Bruno Demo" })

test.describe("sem sessão", () => {
  test.use({ storageState: { cookies: [], origins: [] } })

  test("CA-002.01 — credenciais válidas levam ao dashboard", async ({ page }) => {
    await login(page, conta)
    await expect(page).toHaveURL(/\/dashboard$/)
    await expect(page.getByRole("heading", { name: "Dashboard", exact: true })).toBeVisible()
  })

  test("CA-002.02 — senha errada e e-mail inexistente dão a mesma mensagem", async ({ page }) => {
    await login(page, { email: conta.email, password: "senha-errada" })
    await expect(appAlerts(page)).toHaveText("E-mail ou senha incorretos.")

    await login(page, { email: emailDemo("nao-existe"), password: "senha-errada" })
    await expect(appAlerts(page)).toHaveText("E-mail ou senha incorretos.")
    await expect(page).toHaveURL(/\/login$/)
  })
})
