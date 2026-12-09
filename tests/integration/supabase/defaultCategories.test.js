const fs = require("fs")
const path = require("path")
const { Client } = require("pg")
const { createClient } = require("@supabase/supabase-js")
const { createTestUser, cleanupTestData } = require("../../helpers/factory")
const { assertLocalSupabase } = require("../../helpers/localSupabase")

// Categorias padrão de cada conta (#116), contra o Supabase local real:
//   - conta nova: o trigger on_auth_user_created cria "Receitas gerais" e "Despesas gerais" junto do
//     perfil;
//   - conta antiga: o backfill da migration dá as mesmas categorias a quem não tem, sem duplicar,
//     sem sobrescrever a categoria que a conta já tinha e sem ressuscitar a que ela excluiu.
//
// O backfill é o bloco DO lido do próprio arquivo da migration (e não uma cópia do SQL), executado
// pelo pg direto no Postgres local: o supabase-js não roda SQL arbitrário. Ele percorre todas as
// contas do banco local, o que é inofensivo: é idempotente e só cria o que falta.

assertLocalSupabase()

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const MIGRATION = path.join(
  __dirname,
  "../../../supabase/migrations/20261208165458_default_categories.sql"
)
const BACKFILL_SQL = fs.readFileSync(MIGRATION, "utf8").match(/^DO \$\$[\s\S]*?^\$\$;/m)[0]

const PADRAO = [
  { name: "Despesas gerais", type: "expense", color: "#EF4444", deleted_at: null },
  { name: "Receitas gerais", type: "income", color: "#10B981", deleted_at: null }
]

const RUN_ID = Date.now().toString(36)
const emailFor = name => `default-cat-${name}-${RUN_ID}@test.local`

const admin = createClient(SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false }
})

// Postgres do Supabase CLI local: porta do [db] em supabase/config.toml, usuário e senha fixos do CLI
const db = new Client({
  host: new URL(SUPABASE_URL).hostname,
  port: 54322,
  user: "postgres",
  password: "postgres",
  database: "postgres"
})

const categoriasDe = async userId => {
  const { data, error } = await admin
    .from("categories")
    .select("name, type, color, deleted_at")
    .eq("user_id", userId)
    .order("name")
  if (error) throw error
  return data
}

const rodarBackfill = () => db.query(BACKFILL_SQL)

const criados = []
const criarConta = async nome => {
  const user = await createTestUser(emailFor(nome))
  criados.push(user.id)
  return user
}

beforeAll(() => db.connect())

afterAll(async () => {
  await cleanupTestData(criados)
  await db.end()
})

describe("categorias padrão de conta nova (#116)", () => {
  it("o cadastro pela chave pública já cria as duas categorias, junto do perfil", async () => {
    const email = emailFor("signup")
    const { data, error } = await createClient(
      SUPABASE_URL,
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
      { auth: { persistSession: false } }
    ).auth.signUp({ email, password: "123456", options: { data: { full_name: "Conta Nova" } } })
    expect(error).toBeNull()
    criados.push(data.user.id)

    expect(await categoriasDe(data.user.id)).toEqual(PADRAO)
  })

  it("a própria conta enxerga as categorias pelo RLS", async () => {
    const email = emailFor("rls")
    await criarConta("rls")
    const client = createClient(SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
      auth: { persistSession: false }
    })
    const { error: loginError } = await client.auth.signInWithPassword({
      email,
      password: "123456"
    })
    expect(loginError).toBeNull()

    const { data, error } = await client.from("categories").select("name, type").order("name")

    expect(error).toBeNull()
    expect(data).toEqual(PADRAO.map(({ name, type }) => ({ name, type })))
  })
})

describe("backfill das contas que já existiam (#116)", () => {
  it("dá as duas categorias à conta antiga, iguais às de uma conta nova", async () => {
    const antiga = await criarConta("antiga")
    // Conta "de antes da migration": sem nenhuma categoria
    await admin.from("categories").delete().eq("user_id", antiga.id)
    expect(await categoriasDe(antiga.id)).toEqual([])

    await rodarBackfill()

    expect(await categoriasDe(antiga.id)).toEqual(PADRAO)
  })

  it("não sobrescreve nem duplica a categoria que a conta já tinha com o mesmo nome e tipo", async () => {
    const conta = await criarConta("propria")
    await admin.from("categories").delete().eq("user_id", conta.id)
    await admin
      .from("categories")
      .insert({ user_id: conta.id, name: "Despesas gerais", type: "expense", color: "#123456" })

    await rodarBackfill()

    expect(await categoriasDe(conta.id)).toEqual([
      { name: "Despesas gerais", type: "expense", color: "#123456", deleted_at: null },
      PADRAO[1]
    ])
  })

  it("não ressuscita a categoria padrão que a conta excluiu (soft delete)", async () => {
    const conta = await criarConta("excluiu")
    await admin
      .from("categories")
      .update({ deleted_at: new Date().toISOString() })
      .eq("user_id", conta.id)
      .eq("name", "Receitas gerais")

    await rodarBackfill()

    const receitas = (await categoriasDe(conta.id)).filter(c => c.name === "Receitas gerais")
    expect(receitas).toHaveLength(1)
    expect(receitas[0].deleted_at).not.toBeNull()
  })

  it("rodar de novo não muda nada (idempotente)", async () => {
    const conta = await criarConta("idempotente")
    await rodarBackfill()
    const antes = await categoriasDe(conta.id)

    await rodarBackfill()

    expect(await categoriasDe(conta.id)).toEqual(antes)
    expect(antes).toEqual(PADRAO)
  })
})
