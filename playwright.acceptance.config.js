// Testes de aceitação da demonstração (npm run demo): um arquivo por user story em tests/acceptance/.
// Diferente do playwright.config.js (tests/e2e/, só local), este roda contra qualquer endereço, porque
// não usa a chave secreta. Quem escolhe o alvo é o scripts/demo.js, pelas variáveis DEMO_*.
const crypto = require("crypto")
const { defineConfig, devices } = require("@playwright/test")

const PORTA_LOCAL = 3100
const alvo = process.env.DEMO_ALVO ?? "local"
const baseURL = process.env.DEMO_BASE_URL ?? `http://localhost:${PORTA_LOCAL}`
const visivel = process.env.DEMO_VISIVEL === "1"

// Definidas aqui também para rodar o config direto (npx playwright test -c ...); os workers herdam
process.env.DEMO_ALVO = alvo
process.env.DEMO_BASE_URL = baseURL
process.env.DEMO_RUN_ID ??= `${Date.now().toString(36)}${crypto.randomBytes(2).toString("hex")}`

module.exports = defineConfig({
  testDir: "tests/acceptance",
  testMatch: "**/*.spec.js",
  // Cada arquivo usa uma conta e roda em série; um worker só para não passar do limite de logins do
  // Supabase hospedado (30 a cada 5 minutos por IP)
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 120_000,
  expect: { timeout: alvo === "local" ? 10_000 : 20_000 },
  reporter: [["list"], ["html", { open: "never", outputFolder: "playwright-report/demo" }]],
  outputDir: "test-results/demo",
  use: {
    baseURL,
    locale: "pt-BR",
    timezoneId: "America/Fortaleza",
    headless: !visivel,
    launchOptions: { slowMo: visivel ? Number(process.env.DEMO_LENTO ?? 350) : 0 },
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    video: "retain-on-failure"
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"], headless: !visivel } }],
  // No local, o mesmo build de produção dos testes E2E, contra o Supabase local
  webServer:
    alvo === "local"
      ? {
          command: `npm run build && npx next start -p ${PORTA_LOCAL}`,
          url: `${baseURL}/api/health`,
          reuseExistingServer: false,
          timeout: 240_000,
          stdout: "ignore",
          stderr: "pipe"
        }
      : undefined
})
