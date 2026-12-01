// US-003 — Ver e editar meu perfil pela tela de configurações (CA-003.01 e CA-003.02).
// Regressão do CA-003.01, que falhava desde a iteração 1 (BUG-06) e foi reconfirmado no teste de
// aceitação de 2026-11-29: a tela abria com os campos vazios porque nunca lia o perfil. Agora ela
// abre preenchida, o botão de salvar só liga quando algo muda e a senha nunca vem preenchida.
const { test, expect } = require("@playwright/test")
const { adminClient, emailFor, deleteRunUsers, createAccount } = require("./support/env")
const { PASSWORD, login, expectDashboard } = require("./support/pages")

const admin = adminClient()

const diana = { name: "Diana E2E", email: emailFor("diana"), password: PASSWORD }

test.beforeAll(async () => {
  const usuario = await createAccount(admin, diana)
  diana.userId = usuario.id
  // O cadastro pela API só leva o nome; data e telefone vêm direto no perfil
  const { error } = await admin
    .from("profiles")
    .update({ birth_date: "1995-04-10", phone: "84999990000" })
    .eq("id", usuario.id)
  if (error) throw error
})

test.afterAll(async () => {
  await deleteRunUsers(admin)
})

const perfilNoBanco = async () => {
  const { data, error } = await admin
    .from("profiles")
    .select("full_name, birth_date, phone")
    .eq("id", diana.userId)
    .single()
  if (error) throw error
  return data
}

test("CA-003.01 e CA-003.02 — abre com os dados atuais e salva só o que mudou", async ({
  page
}) => {
  await login(page, diana)
  await expectDashboard(page)
  await page.goto("/settings")

  const nome = page.getByLabel("Nome Completo")
  const telefone = page.getByLabel("Telefone")
  const salvar = page.getByRole("button", { name: "Salvar Alterações" })

  // CA-003.01: dados atuais preenchidos, senha vazia, nada para salvar
  await expect(nome).toHaveValue("Diana E2E")
  await expect(page.getByLabel("Data de Nascimento")).toHaveValue("1995-04-10")
  await expect(telefone).toHaveValue("84999990000")
  await expect(page.getByLabel("Nova Senha")).toHaveValue("")
  await expect(salvar).toBeDisabled()

  // Mudar e desfazer volta o botão ao estado inicial
  await nome.fill("Diana Editada")
  await expect(salvar).toBeEnabled()
  await nome.fill("Diana E2E")
  await expect(salvar).toBeDisabled()

  // CA-003.02: nome novo e telefone apagado (o telefone é opcional: vazio remove)
  await nome.fill("Diana Editada")
  await telefone.fill("")
  await salvar.click()

  await expect(page.getByText("Alterações salvas com sucesso!")).toBeVisible()
  await expect(salvar).toBeDisabled()
  expect(await perfilNoBanco()).toEqual({
    full_name: "Diana Editada",
    birth_date: "1995-04-10",
    phone: null
  })

  // Reabrir a tela mostra o que ficou gravado
  await page.reload()
  await expect(nome).toHaveValue("Diana Editada")
  await expect(telefone).toHaveValue("")
})
