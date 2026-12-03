// US-005 — Acesso restrito às minhas informações. Sem conta: o visitante não tem sessão.
const { test, expect } = require("@playwright/test")

for (const rota of ["/dashboard", "/transactions", "/categories", "/settings"]) {
  test(`CA-005.01 — visitante sem sessão em ${rota} vai para o login`, async ({ page }) => {
    await page.goto(rota)
    await expect(page).toHaveURL(/\/login$/)
    await expect(page.getByRole("button", { name: "Entrar" })).toBeVisible()
  })
}
