import { createRateLimiter, clientIp } from "@/lib/security/rateLimit"

// Relógio controlado pelo teste: a janela anda só quando o teste manda
function relogio(inicio = 1_000_000) {
  let agora = inicio
  return { now: () => agora, avancar: ms => (agora += ms) }
}

const pedidos = (limiter, ip, n) => Array.from({ length: n }, () => limiter.check(ip))

describe("createRateLimiter", () => {
  it("aceita até o limite e recusa a seguinte, com o tempo de espera", () => {
    const { now } = relogio()
    const limiter = createRateLimiter({ limit: 3, windowMs: 60_000, now })

    const aceitos = pedidos(limiter, "1.1.1.1", 3)
    expect(aceitos.map(r => r.allowed)).toEqual([true, true, true])
    expect(aceitos.map(r => r.remaining)).toEqual([2, 1, 0])

    expect(limiter.check("1.1.1.1")).toEqual({
      allowed: false,
      remaining: 0,
      retryAfterSeconds: 60
    })
  })

  it("conta cada IP separado", () => {
    const { now } = relogio()
    const limiter = createRateLimiter({ limit: 1, windowMs: 60_000, now })

    expect(limiter.check("1.1.1.1").allowed).toBe(true)
    expect(limiter.check("1.1.1.1").allowed).toBe(false)
    expect(limiter.check("2.2.2.2").allowed).toBe(true)
  })

  it("libera de novo quando a requisição mais antiga sai da janela", () => {
    const { now, avancar } = relogio()
    const limiter = createRateLimiter({ limit: 2, windowMs: 60_000, now })

    limiter.check("1.1.1.1")
    avancar(20_000)
    limiter.check("1.1.1.1")
    const recusado = limiter.check("1.1.1.1")
    // A primeira sai da janela em 40 s
    expect(recusado).toEqual(expect.objectContaining({ allowed: false, retryAfterSeconds: 40 }))

    avancar(40_000)
    expect(limiter.check("1.1.1.1").allowed).toBe(true)
    // A segunda ainda está na janela: só cabia mais uma
    expect(limiter.check("1.1.1.1").allowed).toBe(false)
  })

  it("não deixa passar o dobro na virada da janela, como faria a janela fixa", () => {
    const { now, avancar } = relogio()
    const limiter = createRateLimiter({ limit: 60, windowMs: 60_000, now })

    avancar(59_000)
    expect(pedidos(limiter, "1.1.1.1", 60).every(r => r.allowed)).toBe(true)
    // Dois segundos depois, numa janela fixa de minuto cheio, o contador já teria zerado
    avancar(2_000)
    expect(limiter.check("1.1.1.1").allowed).toBe(false)
  })

  it("requisição recusada não ocupa lugar na janela", () => {
    const { now, avancar } = relogio()
    const limiter = createRateLimiter({ limit: 1, windowMs: 60_000, now })

    limiter.check("1.1.1.1")
    avancar(30_000)
    // Insistir durante a espera não empurra a liberação para depois
    pedidos(limiter, "1.1.1.1", 10)
    avancar(30_000)
    expect(limiter.check("1.1.1.1").allowed).toBe(true)
  })

  it("limita a memória: com o mapa cheio, descarta o IP parado há mais tempo", () => {
    const { now, avancar } = relogio()
    const limiter = createRateLimiter({ limit: 1, windowMs: 60_000, maxKeys: 2, now })

    limiter.check("1.1.1.1")
    avancar(1_000)
    limiter.check("2.2.2.2")
    avancar(1_000)
    // Terceiro IP com o mapa cheio: o 1.1.1.1, o mais antigo, sai
    expect(limiter.check("3.3.3.3").allowed).toBe(true)

    expect(limiter.check("1.1.1.1").allowed).toBe(true)
    // O 3.3.3.3 continua contado
    expect(limiter.check("3.3.3.3").allowed).toBe(false)
  })

  it("uma requisição aceita põe o IP no fim da fila de descarte", () => {
    const { now, avancar } = relogio()
    const limiter = createRateLimiter({ limit: 2, windowMs: 60_000, maxKeys: 2, now })

    limiter.check("1.1.1.1")
    avancar(1_000)
    limiter.check("2.2.2.2")
    avancar(1_000)
    // O 1.1.1.1 volta a pedir: agora o parado há mais tempo é o 2.2.2.2
    limiter.check("1.1.1.1")
    limiter.check("3.3.3.3")

    // O 1.1.1.1 continua contado (2 de 2) e o 2.2.2.2 saiu
    expect(limiter.check("1.1.1.1").allowed).toBe(false)
    expect(limiter.check("2.2.2.2").remaining).toBe(1)
  })
})

describe("clientIp", () => {
  const requisicao = headers => new Request("https://app.test/api/status", { headers })

  it("usa o primeiro IP do x-forwarded-for, o do cliente original", () => {
    expect(clientIp(requisicao({ "x-forwarded-for": "200.1.2.3, 10.0.0.1" }))).toBe("200.1.2.3")
  })

  it("cai para o x-real-ip sem x-forwarded-for", () => {
    expect(clientIp(requisicao({ "x-real-ip": "200.1.2.3" }))).toBe("200.1.2.3")
  })

  it("sem nenhum dos dois, junta todo mundo numa chave só", () => {
    expect(clientIp(requisicao({}))).toBe("desconhecido")
  })
})

describe("/api/status — limite por IP", () => {
  const savedEnv = { ...process.env }

  let GET
  beforeEach(() => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "http://127.0.0.1:54321"
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "sb_publishable_teste"
    // Módulo novo a cada teste: o contador do limite começa zerado
    jest.isolateModules(() => {
      ;({ GET } = require("@/app/api/status/route"))
    })
    jest.spyOn(console, "error").mockImplementation(() => {})
    jest
      .spyOn(global, "fetch")
      .mockImplementation(async url =>
        String(url).includes("health_check")
          ? new Response("true", { status: 200, headers: { "Content-Type": "application/json" } })
          : new Response("{}", { status: 200 })
      )
  })

  afterEach(() => {
    process.env = { ...savedEnv }
    jest.restoreAllMocks()
  })

  const chamar = ip =>
    GET(new Request("https://app.test/api/status", { headers: { "x-forwarded-for": ip } }))

  it("responde 429 com Retry-After a partir da 61ª chamada do mesmo IP no minuto", async () => {
    for (let i = 0; i < 60; i++) expect((await chamar("200.1.2.3")).status).toBe(200)

    const barrada = await chamar("200.1.2.3")

    expect(barrada.status).toBe(429)
    expect(Number(barrada.headers.get("Retry-After"))).toBeGreaterThanOrEqual(1)
    // O CDN não pode guardar o 429 e servi-lo a quem não passou do limite
    expect(barrada.headers.get("Cache-Control")).toBe("no-store")
    expect(await barrada.json()).toEqual(
      expect.objectContaining({
        status: "error",
        error: expect.stringMatching(/^Muitas requisições/)
      })
    )
  })

  it("a chamada barrada não dispara nenhuma checagem", async () => {
    for (let i = 0; i < 60; i++) await chamar("200.1.2.3")
    global.fetch.mockClear()

    await chamar("200.1.2.3")

    expect(global.fetch).not.toHaveBeenCalled()
  })

  it("outro IP continua sendo atendido", async () => {
    for (let i = 0; i < 61; i++) await chamar("200.1.2.3")

    expect((await chamar("200.9.9.9")).status).toBe(200)
  })
})
