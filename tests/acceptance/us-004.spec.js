// US-004 — Excluir minha conta. A exclusão é o próprio teste, então a limpeza do fim não tem o que
// fazer.
const { test, expect } = require("@playwright/test")
const { appAlerts, contaDaSpec, criarCategoria, excluirPelaTela, login } = require("./support/demo")

const conta = contaDaSpec("us004", { nome: "Diego Demo" })
const local = process.env.DEMO_ALVO === "local"

test("CA-004.01, CA-004.02 e CA-004.04 — excluir a conta confirma, sai e não deixa voltar", async ({
  page
}) => {
  // Um dado da conta, para a exclusão ter o que apagar em cascata
  await criarCategoria(page, { nome: "Mercado" })

  // Só no local há a chave secreta para olhar o banco por fora (nunca em Preview/produção, #75)
  const env = local ? require("../e2e/support/env") : null
  const admin = local ? env.adminClient() : null
  const [usuario] = local ? await env.findUsersByEmail(admin, conta.email) : []

  await excluirPelaTela(page)
  conta.excluida = true

  // CA-004.04: a área logada manda de volta para o login
  await page.goto("/dashboard")
  await expect(page).toHaveURL(/\/login$/)

  // CA-004.02: a conta não existe mais, então a senha dela não entra
  await login(page, conta)
  await expect(appAlerts(page)).toHaveText("E-mail ou senha incorretos.")

  // CA-004.02 no banco (só no local): perfil e categorias apagados em cascata
  if (local) {
    const { data: perfis } = await admin.from("profiles").select("id").eq("id", usuario.id)
    const { data: categorias } = await admin
      .from("categories")
      .select("id")
      .eq("user_id", usuario.id)
    expect(perfis).toEqual([])
    expect(categorias).toEqual([])
  }
})
