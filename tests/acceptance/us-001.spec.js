// US-001 — Criar conta. A conta desta spec nasce do próprio CA-001.01.
const { test, expect } = require("@playwright/test")
const { register } = require("../e2e/support/pages")
const { appAlerts, contaDaSpec, emailDemo } = require("./support/demo")

const conta = contaDaSpec("us001", { nome: "Ana Demo" })

test("CA-001.01 e CA-001.04 — o cadastro cria a conta e entra sem nenhum erro na tela", async ({
  page
}) => {
  // A conta foi cadastrada pela tela antes do teste; com a sessão dela, o dashboard abre direto
  await page.goto("/dashboard")
  await expect(page.getByRole("heading", { name: "Dashboard", exact: true })).toBeVisible()
  await expect(appAlerts(page)).toHaveCount(0)

  // O perfil foi gravado: Configurações mostra o nome informado no cadastro
  await page.goto("/settings")
  await expect(page.getByLabel("Nome Completo")).toHaveValue(conta.name)
})

test.describe("sem sessão", () => {
  test.use({ storageState: { cookies: [], origins: [] } })

  test("CA-001.02 — e-mail já cadastrado mostra a mensagem e não cria outra conta", async ({
    page
  }) => {
    await register(page, { email: conta.email, name: "Outra Pessoa", password: "outra-senha-9" })
    await expect(appAlerts(page)).toContainText("E-mail já cadastrado")
    await expect(page).toHaveURL(/\/register$/)
  })

  test("CA-001.03 — senha com menos de 6 caracteres é barrada sem chamar o Auth", async ({
    page
  }) => {
    const cadastros = []
    page.on("request", req => req.url().includes("/auth/v1/signup") && cadastros.push(req.url()))

    await register(page, { email: emailDemo("senha-curta"), password: "12345" })

    await expect(appAlerts(page)).toHaveText("A senha deve ter pelo menos 6 caracteres")
    await expect(page.getByLabel("Senha")).toHaveAttribute("aria-invalid", "true")
    await expect(page).toHaveURL(/\/register$/)
    expect(cadastros).toHaveLength(0)
  })
})
