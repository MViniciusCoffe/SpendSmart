// Teste de carga das checagens de saúde, com o k6 (roda no Docker, pelo scripts/load.js).
//
// Duas rotas, para separar onde está o custo:
// - /api/health (vida): sem I/O, mede só o Next.js;
// - /health (prontidão): consulta o banco (RPC health_check) e o Auth do Supabase a cada chamada.
//
// Perfis (variável PERFIL), na ordem que a documentação do k6 recomenda (smoke primeiro):
// - smoke: taxa baixa e constante, confere o script e mede a linha de base;
// - carga: sobe até a taxa de uso esperada, mantém e desce;
// - estresse: rampa lenta que atravessa o limite medido no local (entre 200 e 300 req/s por rota,
//   docs/testes/plano-de-testes.md), para o gráfico mostrar onde o app degrada. Reprovar aqui é o esperado.
//
// O executor é de taxa de chegada (modelo aberto): o k6 mantém as requisições por segundo mesmo
// quando o app fica lento. No modelo fechado (constant-vus) cada usuário virtual espera a resposta
// anterior, a taxa cai justamente quando o app sofre e o teste esconde a lentidão.
//
// Os thresholds reprovam a execução (código de saída 99) quando estouram: o teste é um quality gate.
import http from "k6/http"
import { check } from "k6"

const BASE_URL = __ENV.BASE_URL || "http://localhost:3100"
const PERFIL = __ENV.PERFIL || "smoke"

// Requisições por segundo de cada rota no patamar de cada perfil
const PERFIS = {
  smoke: { taxa: 2, subida: null, patamar: "30s", descida: null },
  carga: { taxa: 20, subida: "30s", patamar: "2m", descida: "15s" },
  estresse: { taxa: 300, subida: "2m", patamar: "30s", descida: "15s" }
}

if (!PERFIS[PERFIL]) {
  throw new Error(`PERFIL desconhecido: ${PERFIL} (use smoke, carga ou estresse)`)
}
// TAXA troca as requisições por segundo do patamar, para explorar sem editar o script
const perfil = { ...PERFIS[PERFIL], taxa: Number(__ENV.TAXA || PERFIS[PERFIL].taxa) }

function cenario(exec) {
  const vus = { preAllocatedVUs: Math.max(5, perfil.taxa), maxVUs: perfil.taxa * 4 }
  if (!perfil.subida) {
    return {
      executor: "constant-arrival-rate",
      exec,
      rate: perfil.taxa,
      timeUnit: "1s",
      duration: perfil.patamar,
      ...vus
    }
  }
  return {
    executor: "ramping-arrival-rate",
    exec,
    startRate: 0,
    timeUnit: "1s",
    stages: [
      { target: perfil.taxa, duration: perfil.subida },
      { target: perfil.taxa, duration: perfil.patamar },
      { target: 0, duration: perfil.descida }
    ],
    ...vus
  }
}

// Limite do p95 da prontidão; LIMITE_P95=1 força a reprovação, para ver o gate funcionando
const LIMITE_P95 = Number(__ENV.LIMITE_P95 || 300)

export const options = {
  scenarios: {
    vida: cenario("vida"),
    prontidao: cenario("prontidao")
  },
  thresholds: {
    // Menos de 1% de falhas (status fora de 2xx/3xx ou erro de rede)
    http_req_failed: ["rate<0.01"],
    // As duas checagens de cada resposta (status e corpo) passam em mais de 99% das vezes
    checks: ["rate>0.99"],
    "http_req_duration{scenario:vida}": ["p(95)<100"],
    "http_req_duration{scenario:prontidao}": [`p(95)<${LIMITE_P95}`, "p(99)<1000"],
    // O k6 não conseguiu iniciar a requisição no horário (faltou usuário virtual): a taxa pedida
    // não foi aplicada e o resultado não vale
    dropped_iterations: ["count==0"]
  },
  summaryTrendStats: ["avg", "med", "p(90)", "p(95)", "p(99)", "max"]
}

// Corpo em JSON, ou null quando a resposta não é JSON (página de erro, conexão recusada): o check
// falha em vez de lançar exceção e interromper a iteração
function corpo(resposta) {
  try {
    return resposta.json()
  } catch {
    return null
  }
}

export function vida() {
  const resposta = http.get(`${BASE_URL}/api/health`)
  check(resposta, {
    "vida: status 200": r => r.status === 200,
    'vida: corpo com status "ok"': r => corpo(r)?.status === "ok"
  })
}

export function prontidao() {
  const resposta = http.get(`${BASE_URL}/health`)
  check(resposta, {
    "prontidão: status 200": r => r.status === 200,
    "prontidão: banco e Auth ok": r => {
      const checks = corpo(r)?.checks
      return checks?.database === "ok" && checks?.auth === "ok"
    }
  })
}
