// US-003 — Ver e editar meu perfil.
const { test, expect } = require("@playwright/test")
const { appAlerts, contaDaSpec, irPara, login, toast } = require("./support/demo")

const conta = contaDaSpec("us003", { nome: "Carla Demo" })
const NOVA_SENHA = "senha-nova-456"

test("CA-003.01 — Configurações abre com os dados atuais, sem a senha", async ({ page }) => {
  await irPara(page, "/settings", "Configurações")
  // Os mesmos valores do cadastro (tests/e2e/support/pages.js)
  await expect(page.getByLabel("Nome Completo")).toHaveValue(conta.name)
  await expect(page.getByLabel("Data de Nascimento")).toHaveValue("1998-05-20")
  await expect(page.getByLabel("Telefone")).toHaveValue("84999998888")
  await expect(page.getByLabel("Nova Senha")).toHaveValue("")
  await expect(page.getByRole("button", { name: "Salvar Alterações" })).toBeDisabled()
})

test("CA-003.02 — o nome alterado é gravado e continua lá depois de recarregar", async ({
  page
}) => {
  await irPara(page, "/settings", "Configurações")
  await expect(page.getByLabel("Nome Completo")).toHaveValue(conta.name)
  await page.getByLabel("Nome Completo").fill("Carla Editada")
  await page.getByRole("button", { name: "Salvar Alterações" }).click()
  await toast(page, "Alterações salvas com sucesso!")

  await page.reload()
  await expect(page.getByLabel("Nome Completo")).toHaveValue("Carla Editada")
})

test("CA-003.03 — a senha nova passa a valer no login e a antiga não", async ({ page }) => {
  await irPara(page, "/settings", "Configurações")
  await expect(page.getByLabel("Nome Completo")).toHaveValue("Carla Editada")
  await page.getByLabel("Nova Senha").fill(NOVA_SENHA)
  await page.getByRole("button", { name: "Salvar Alterações" }).click()
  await toast(page, "Alterações salvas com sucesso!")
  conta.password = NOVA_SENHA

  await page.getByRole("button", { name: "Sair", exact: true }).first().click()
  await expect(page).toHaveURL(/\/login$/)

  await login(page, { email: conta.email, password: "senha-e2e-123" })
  await expect(appAlerts(page)).toHaveText("E-mail ou senha incorretos.")

  await login(page, { email: conta.email, password: NOVA_SENHA })
  await expect(page).toHaveURL(/\/dashboard$/)
  // O "Sair" encerrou a sessão salva; a limpeza do fim usa esta nova
  await page.context().storageState({ path: conta.sessao })
})
