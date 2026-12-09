#!/usr/bin/env node
/**
 * Teste de carga das checagens de saúde (/api/health e /health) e do limite de requisições do
 * /api/status, com o k6 no Docker.
 *
 *   npm run test:load                          perfil smoke: taxa baixa, mede a linha de base
 *   npm run test:load -- --perfil carga        sobe até a taxa de uso esperada, mantém e desce
 *   npm run test:load -- --perfil estresse     rampa que passa do limite medido (reprovar é o esperado)
 *   npm run test:load -- --perfil limite       60 por minuto do mesmo IP no /api/status, depois 429
 *   npm run test:load -- --painel              abre o painel do k6 no navegador durante o teste
 *   npm run test:load -- --sem-build           reaproveita o build anterior (.next)
 *
 * Roda só contra o build de produção local (next start na porta 3100) com o Supabase local. Nunca
 * contra a Vercel: a carga gastaria a cota do plano e pareceria um ataque à própria conta.
 *
 * O relatório HTML fica em test-results/load/<perfil>.html. O comando sai com o código do k6:
 * 0 quando todos os thresholds passam, 99 quando algum estoura.
 */

const fs = require("fs")
const net = require("net")
const path = require("path")
const { spawn, spawnSync } = require("child_process")
const dotenv = require("dotenv")

const RAIZ = path.resolve(__dirname, "..")
const PORTA = 3100
const PORTA_PAINEL = 5665
const URL_LOCAL = `http://localhost:${PORTA}`
// Mesma versão fixa em todo lugar que roda o k6 (docs/testes/plano-de-testes.md)
const IMAGEM_K6 = "grafana/k6:2.4.0"
// Perfil → script do k6. O "limite" tem script próprio: mede o 429 do /api/status, não a latência
const SCRIPTS = {
  smoke: "tests/load/health.js",
  carga: "tests/load/health.js",
  estresse: "tests/load/health.js",
  limite: "tests/load/status-rate-limit.js"
}
const PERFIS = Object.keys(SCRIPTS)

const cor = (codigo, texto) => (process.stdout.isTTY ? `\x1b[${codigo}m${texto}\x1b[0m` : texto)
const negrito = texto => cor(1, texto)
const cinza = texto => cor(90, texto)
const verde = texto => cor(32, texto)
const amarelo = texto => cor(33, texto)
const vermelho = texto => cor(31, texto)

function falhar(mensagem) {
  console.error(vermelho(`\n✖ ${mensagem}\n`))
  process.exit(1)
}

function lerArgumentos(argv) {
  const opcoes = { perfil: "smoke", painel: false, build: true }
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    if (arg === "--perfil") opcoes.perfil = argv[++i]
    else if (arg === "--painel") opcoes.painel = true
    else if (arg === "--sem-build") opcoes.build = false
    else if (arg === "--ajuda" || arg === "--help" || arg === "-h") opcoes.ajuda = true
    else falhar(`Opção desconhecida: ${arg} (use --ajuda)`)
  }
  if (!PERFIS.includes(opcoes.perfil)) {
    falhar(`Perfil desconhecido: ${opcoes.perfil} (use ${PERFIS.join(", ")})`)
  }
  return opcoes
}

function mostrarAjuda() {
  const topo = fs.readFileSync(__filename, "utf8").split("*/")[0]
  console.log(
    topo
      .split("\n")
      .slice(2)
      .map(linha => linha.replace(/^ \* ?/, ""))
      .join("\n")
  )
}

function conferirAmbiente(opcoes) {
  const envLocal = path.join(RAIZ, ".env.local")
  if (!fs.existsSync(envLocal)) falhar("Falta o .env.local. Rode: supabase start (veja o README)")
  const { NEXT_PUBLIC_SUPABASE_URL: url } = dotenv.parse(fs.readFileSync(envLocal))
  const host = url ? new URL(url).hostname : ""
  if (!["127.0.0.1", "localhost"].includes(host)) {
    falhar("O .env.local não aponta para o Supabase local; o teste de carga só roda no local.")
  }
  const supabase = spawnSync("npx", ["supabase", "status"], { cwd: RAIZ, stdio: "ignore" })
  if (supabase.status !== 0) falhar("O Supabase local não está rodando. Rode: npm run infra:up")
  const docker = spawnSync("docker", ["info"], { stdio: "ignore" })
  if (docker.status !== 0) falhar("O Docker não está respondendo (o k6 roda na imagem oficial).")
  if (!fs.existsSync(path.join(RAIZ, ".next", "BUILD_ID")) && !opcoes.build) {
    falhar("Não há build anterior em .next; rode sem --sem-build.")
  }
}

const portaOcupada = porta =>
  new Promise(resolve => {
    const socket = net.connect(porta, "127.0.0.1")
    socket.once("connect", () => {
      socket.destroy()
      resolve(true)
    })
    socket.once("error", () => resolve(false))
  })

async function esperarServidor(url, limiteMs) {
  const fim = Date.now() + limiteMs
  while (Date.now() < fim) {
    try {
      const resposta = await fetch(`${url}/api/health`, { signal: AbortSignal.timeout(2000) })
      if (resposta.ok) return
    } catch {
      // ainda subindo
    }
    await new Promise(resolve => setTimeout(resolve, 500))
  }
  falhar(`O servidor não respondeu em ${url}/api/health dentro de ${limiteMs / 1000}s`)
}

function abrirNavegador(url) {
  const comando = process.platform === "darwin" ? "open" : "xdg-open"
  spawn(comando, [url], { stdio: "ignore", detached: true }).unref()
}

async function main() {
  const opcoes = lerArgumentos(process.argv.slice(2))
  if (opcoes.ajuda) return mostrarAjuda()

  console.log(negrito(`\nTeste de carga — perfil ${opcoes.perfil}`))
  console.log(cinza(`Alvo: ${URL_LOCAL} (build de produção + Supabase local), k6 ${IMAGEM_K6}\n`))

  conferirAmbiente(opcoes)
  if (await portaOcupada(PORTA)) {
    falhar(`A porta ${PORTA} já está em uso; encerre o outro servidor (ex.: npm run demo, E2E).`)
  }
  if (opcoes.painel && (await portaOcupada(PORTA_PAINEL))) {
    falhar(`A porta ${PORTA_PAINEL} do painel do k6 já está em uso.`)
  }

  if (opcoes.build) {
    console.log(cinza("Build de produção (cerca de 1 minuto)…"))
    const build = spawnSync("npm", ["run", "build", "--silent"], { cwd: RAIZ, stdio: "inherit" })
    if (build.status !== 0) falhar("O build falhou.")
  }

  // Grupo de processos próprio: o Ctrl+C do terminal não derruba o servidor no meio do teste, e no
  // fim o grupo inteiro (npx → next) é encerrado de uma vez
  const servidor = spawn("npx", ["next", "start", "-p", String(PORTA)], {
    cwd: RAIZ,
    stdio: "ignore",
    detached: true
  })
  const encerrarServidor = () => {
    try {
      process.kill(-servidor.pid, "SIGTERM")
    } catch {
      // já encerrado
    }
  }
  process.on("exit", encerrarServidor)

  await esperarServidor(URL_LOCAL, 60_000)
  console.log(verde(`✔ Servidor no ar em ${URL_LOCAL}`))

  const saida = path.join("test-results", "load")
  fs.mkdirSync(path.join(RAIZ, saida), { recursive: true })
  const relatorio = path.join(saida, `${opcoes.perfil}.html`)

  const ambiente = {
    PERFIL: opcoes.perfil,
    BASE_URL: URL_LOCAL,
    K6_WEB_DASHBOARD: "true",
    K6_WEB_DASHBOARD_PERIOD: "2s",
    K6_WEB_DASHBOARD_EXPORT: relatorio,
    // Sem --painel, nenhuma porta aberta: o relatório é exportado mesmo assim
    K6_WEB_DASHBOARD_PORT: opcoes.painel ? String(PORTA_PAINEL) : "-1"
  }
  for (const nome of ["LIMITE_P95", "TAXA"]) {
    if (process.env[nome]) ambiente[nome] = process.env[nome]
  }

  const uid = process.getuid?.()
  const gid = process.getgid?.()
  const argumentos = [
    "run",
    "--rm",
    // Rede do host: o k6 alcança o localhost:3100 e o painel aparece no localhost:5665
    "--network",
    "host",
    // Os arquivos gerados (relatório) ficam com o seu usuário, não com o root
    ...(uid !== undefined ? ["--user", `${uid}:${gid}`] : []),
    "-v",
    `${RAIZ}:/work`,
    "-w",
    "/work",
    ...Object.entries(ambiente).flatMap(([nome, valor]) => ["-e", `${nome}=${valor}`]),
    IMAGEM_K6,
    "run",
    SCRIPTS[opcoes.perfil]
  ]

  if (opcoes.painel) {
    console.log(
      amarelo(
        `Painel ao vivo: http://localhost:${PORTA_PAINEL}` +
          "\nNo fim do teste, feche a aba do painel: o k6 só encerra depois disso."
      )
    )
    setTimeout(() => abrirNavegador(`http://localhost:${PORTA_PAINEL}`), 3000)
  }

  // O Ctrl+C chega ao k6 (o docker repassa o sinal), que para o teste e ainda mostra o resumo.
  // Este processo só espera, para encerrar o servidor e dizer onde ficou o relatório.
  process.on("SIGINT", () => {})

  const k6 = spawn("docker", argumentos, { cwd: RAIZ, stdio: "inherit" })
  const codigo = await new Promise(resolve => k6.on("close", resolve))

  encerrarServidor()
  if (fs.existsSync(path.join(RAIZ, relatorio))) {
    console.log(cinza(`\nRelatório HTML: ${relatorio} (abra no navegador)`))
  }
  if (codigo === 0) console.log(verde("✔ Todos os thresholds passaram.\n"))
  else if (codigo === 99) console.log(vermelho("✖ Algum threshold estourou (código 99).\n"))
  else console.log(vermelho(`✖ O k6 terminou com o código ${codigo}.\n`))
  process.exit(codigo ?? 1)
}

main()
