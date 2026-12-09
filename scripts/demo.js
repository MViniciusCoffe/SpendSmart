#!/usr/bin/env node
/**
 * Demonstração dos use cases (US-001 a US-016) no navegador, com Playwright.
 *
 *   npm run demo -- --lista                    o que cada US testa e o que fica de fora
 *   npm run demo                               todas as US no local (build + Supabase local)
 *   npm run demo -- --alvo producao            todas as US em produção
 *   npm run demo -- --alvo preview --url URL   todas as US num deploy de Preview
 *   npm run demo -- --us 1,6,13 --visivel      só algumas US, com o navegador aberto e em câmera lenta
 *   npm run demo:relatorio                     abre o relatório HTML da última execução
 *
 * Cada US cadastra uma conta de teste pela tela (demo-<execução>-usNNN@example.com) e a exclui pela
 * tela no fim. Se alguma não puder ser excluída, o e-mail é listado no fim.
 */

const crypto = require("crypto")
const fs = require("fs")
const path = require("path")
const readline = require("readline")
const { spawnSync } = require("child_process")
const dotenv = require("dotenv")
const { USE_CASES } = require("../tests/acceptance/use-cases")

const RAIZ = path.resolve(__dirname, "..")
const PENDENTES = path.join(RAIZ, "test-results", "demo-contas-pendentes.txt")

const ALVOS = {
  local: {
    nome: "Local (build de produção + Supabase local)",
    url: "http://localhost:3100"
  },
  preview: { nome: "Preview da Vercel (projeto Supabase de Preview)", url: null },
  producao: {
    nome: "Produção (Vercel + Supabase de produção)",
    url: "https://spend-smart-lilac.vercel.app"
  }
}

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
  const opcoes = { alvo: "local", us: null, url: null, visivel: false, lista: false, sim: false }
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    if (arg === "--lista" || arg === "--list") opcoes.lista = true
    else if (arg === "--visivel" || arg === "--headed") opcoes.visivel = true
    else if (arg === "--sim" || arg === "-y") opcoes.sim = true
    else if (arg === "--alvo") opcoes.alvo = argv[++i]
    else if (arg === "--url") opcoes.url = argv[++i]
    else if (arg === "--us") opcoes.us = argv[++i]
    else if (arg === "--lento") opcoes.lento = argv[++i]
    else if (arg === "--ajuda" || arg === "--help" || arg === "-h") opcoes.ajuda = true
    else falhar(`Opção desconhecida: ${arg} (use --ajuda)`)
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

// "1,6,013" ou "US-001,US-006" → ["US-001", "US-006", "US-013"]
function escolherUseCases(texto) {
  if (!texto) return USE_CASES
  const pedidos = texto.split(",").map(parte => {
    const numero = Number(parte.replace(/^US-?/i, "").trim())
    return `US-${String(numero).padStart(3, "0")}`
  })
  const desconhecidos = pedidos.filter(id => !USE_CASES.some(uc => uc.id === id))
  if (desconhecidos.length) falhar(`US inexistente: ${desconhecidos.join(", ")} (veja --lista)`)
  return USE_CASES.filter(uc => pedidos.includes(uc.id))
}

function mostrarLista(useCases) {
  console.log(negrito("\nUse cases testados no navegador (docs/produto/user-stories.md)\n"))
  for (const uc of useCases) {
    console.log(`${negrito(uc.id)}  ${uc.titulo}`)
    console.log(`        ${uc.descricao}`)
    console.log(cinza(`        Critérios: ${uc.criterios.join(", ")}`))
    for (const fora of uc.fora ?? []) {
      console.log(amarelo(`        Fora do navegador: ${fora.id} — ${fora.motivo}`))
      console.log(cinza(`          coberto por ${fora.cobertura}`))
    }
    console.log()
  }
  const total = useCases.reduce((soma, uc) => soma + uc.criterios.length, 0)
  const fora = useCases.reduce((soma, uc) => soma + (uc.fora?.length ?? 0), 0)
  console.log(
    `${total} critérios no navegador, ${fora} cobertos por testes automatizados fora dele.\n`
  )
}

function conferirLocal() {
  const envLocal = path.join(RAIZ, ".env.local")
  if (!fs.existsSync(envLocal)) falhar("Falta o .env.local. Rode: supabase start (veja o README)")
  const { NEXT_PUBLIC_SUPABASE_URL: url } = dotenv.parse(fs.readFileSync(envLocal))
  const host = url ? new URL(url).hostname : ""
  if (!["127.0.0.1", "localhost"].includes(host)) {
    falhar("O .env.local não aponta para o Supabase local; o alvo local exige `supabase start`.")
  }
  const status = spawnSync("npx", ["supabase", "status"], { cwd: RAIZ, stdio: "ignore" })
  if (status.status !== 0) falhar("O Supabase local não está rodando. Rode: npm run infra:up")
}

// Mesmo endpoint do smoke test do deploy: banco e Auth no ar, e qual commit respondeu
async function conferirSaude(url) {
  try {
    const resposta = await fetch(`${url}/health`, { signal: AbortSignal.timeout(15_000) })
    const corpo = await resposta.json()
    const commit = corpo.commit ? corpo.commit.slice(0, 7) : "desconhecido"
    if (!resposta.ok) falhar(`${url}/health respondeu ${resposta.status}: banco ou Auth fora do ar`)
    console.log(verde(`✔ ${url} no ar (banco e Auth ok, commit ${commit})`))
  } catch (erro) {
    falhar(`Não foi possível acessar ${url}/health (${erro.message})`)
  }
}

async function confirmar(pergunta) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout })
  const resposta = await new Promise(resolve => rl.question(pergunta, resolve))
  rl.close()
  return /^s(im)?$/i.test(resposta.trim())
}

function lerPendentes(url) {
  if (!fs.existsSync(PENDENTES)) return []
  return fs
    .readFileSync(PENDENTES, "utf8")
    .split("\n")
    .filter(linha => linha.endsWith(`\t${url}`))
    .map(linha => linha.split("\t")[0])
}

async function main() {
  const opcoes = lerArgumentos(process.argv.slice(2))
  if (opcoes.ajuda) return mostrarAjuda()

  const useCases = escolherUseCases(opcoes.us)
  if (opcoes.lista) return mostrarLista(useCases)

  const alvo = ALVOS[opcoes.alvo]
  if (!alvo) falhar(`Alvo desconhecido: ${opcoes.alvo} (use local, preview ou producao)`)
  const url = (opcoes.url ?? alvo.url)?.replace(/\/$/, "")
  if (!url) falhar("O alvo preview precisa do endereço do deploy: --url https://...vercel.app")

  console.log(negrito(`\nDemonstração dos use cases — ${alvo.nome}`))
  console.log(`Endereço: ${url}`)
  console.log(`Use cases: ${useCases.map(uc => uc.id).join(", ")}\n`)

  if (opcoes.alvo === "local") {
    conferirLocal()
    console.log(cinza("O build de produção leva cerca de 1 minuto antes do primeiro teste.\n"))
  } else {
    await conferirSaude(url)
    console.log(
      amarelo(
        `\nSerão criadas ${useCases.length} ou mais contas de teste (demo-…@example.com) nesse ambiente;` +
          "\ncada uma é excluída pela tela no fim do próprio teste."
      )
    )
    if (opcoes.alvo === "producao" && !opcoes.sim && !(await confirmar("Continuar? (s/N) "))) {
      console.log("Cancelado.")
      return
    }
  }

  // Ctrl+C chega também ao Playwright, que interrompe o teste e ainda roda a limpeza (exclui as
  // contas). Este processo só espera ele terminar, para mostrar no fim o que não foi excluído.
  // Um segundo Ctrl+C encerra o Playwright sem limpeza.
  process.on("SIGINT", () => {})

  const runId = `${Date.now().toString(36)}${crypto.randomBytes(2).toString("hex")}`
  const arquivos = opcoes.us ? useCases.map(uc => `tests/acceptance/${uc.id.toLowerCase()}`) : []
  const execucao = spawnSync(
    "npx",
    ["playwright", "test", "-c", "playwright.acceptance.config.js", ...arquivos],
    {
      cwd: RAIZ,
      stdio: "inherit",
      env: {
        ...process.env,
        DEMO_ALVO: opcoes.alvo,
        DEMO_BASE_URL: url,
        DEMO_RUN_ID: runId,
        DEMO_VISIVEL: opcoes.visivel ? "1" : "0",
        DEMO_LENTO: opcoes.lento ?? "350"
      }
    }
  )

  const pendentes = lerPendentes(url).filter(email => email.includes(`demo-${runId}-`))
  if (pendentes.length) {
    console.log(
      amarelo("\nContas de teste que não foram excluídas (apague pelo painel do Supabase):")
    )
    for (const email of pendentes) console.log(amarelo(`  ${email}`))
  }

  console.log(cinza("\nRelatório com cada critério: npm run demo:relatorio\n"))
  process.exit(execucao.status ?? 1)
}

main()
