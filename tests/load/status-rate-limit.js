// Limite de requisições do /api/status (60 por minuto por IP), com o k6 (pelo scripts/load.js,
// npm run test:load -- --perfil limite).
//
// Dois cenários ao mesmo tempo, durante 1 minuto, a 2 req/s cada:
// - um_ip: todas as requisições com o mesmo IP. As 60 primeiras passam (200) e o resto recebe 429
//   com Retry-After: no painel, a curva de 200 para e a de 429 começa;
// - muitos_ips: um IP diferente a cada requisição. Nenhuma pode ser barrada: o limite é por IP,
//   não da rota inteira.
//
// O IP vai no x-forwarded-for. No local o next start repassa o header como o cliente mandou, e é
// isso que deixa o teste simular vários IPs; na Vercel o header é sobrescrito com o IP real.
//
// O servidor precisa ter acabado de subir (o scripts/load.js garante): o contador fica na memória
// e uma execução anterior deixaria o IP fixo já barrado.
import http from "k6/http"
import { check } from "k6"
import { Counter } from "k6/metrics"
import execution from "k6/execution"

const BASE_URL = __ENV.BASE_URL || "http://localhost:3100"
const LIMITE = 60

const aceitas = new Counter("um_ip_aceitas")
const barradas = new Counter("um_ip_barradas")

const cenario = exec => ({
  executor: "constant-arrival-rate",
  exec,
  rate: 2,
  timeUnit: "1s",
  duration: "1m",
  preAllocatedVUs: 5,
  maxVUs: 20
})

export const options = {
  scenarios: {
    um_ip: cenario("umIp"),
    muitos_ips: cenario("muitosIps")
  },
  thresholds: {
    // Nunca mais que o limite passa do mesmo IP na janela de 1 minuto
    um_ip_aceitas: [`count<=${LIMITE}`],
    // E o limite age: das cerca de 120 requisições, metade é barrada (margem para o arredondamento
    // do início e do fim do cenário)
    um_ip_barradas: [`count>=${LIMITE - 10}`],
    // Cada resposta tem o status e os headers esperados (ver os checks abaixo)
    checks: ["rate==1"],
    // 429 é resposta esperada aqui; erro de verdade é 5xx ou falha de rede
    http_req_failed: ["rate==0"]
  },
  summaryTrendStats: ["avg", "med", "p(95)", "max"]
}

const esperados = http.expectedStatuses(200, 429)

export function umIp() {
  const resposta = http.get(`${BASE_URL}/api/status`, {
    // 203.0.113.0/24: faixa reservada para documentação (RFC 5737)
    headers: { "X-Forwarded-For": "203.0.113.10" },
    responseCallback: esperados,
    tags: { ip: "fixo" }
  })
  if (resposta.status === 200) aceitas.add(1)
  if (resposta.status === 429) barradas.add(1)
  check(resposta, {
    "um IP: 200 ou 429": r => r.status === 200 || r.status === 429,
    "um IP: 429 traz Retry-After e no-store": r =>
      r.status !== 429 ||
      (Number(r.headers["Retry-After"]) >= 1 && r.headers["Cache-Control"] === "no-store")
  })
}

export function muitosIps() {
  // Um IP da faixa privada 10.0.0.0/8 por requisição. O contador do cenário é único entre os
  // usuários virtuais; o __ITER se repetiria entre eles
  const n = execution.scenario.iterationInTest
  const ip = `10.0.${Math.floor(n / 256) % 256}.${n % 256}`
  const resposta = http.get(`${BASE_URL}/api/status`, {
    headers: { "X-Forwarded-For": ip },
    tags: { ip: "variado" }
  })
  check(resposta, { "muitos IPs: nenhum barrado": r => r.status === 200 })
}
