# Testes de carga

Carga e estresse das checagens de saúde e o limite de requisições do `/api/status`, com o
[k6](https://grafana.com/docs/k6/latest/) pela imagem oficial no Docker (versão fixa em
`scripts/load.js`, sem dependência npm). Roda **só no build local contra o Supabase local**: contra a
Vercel gastaria a cota do plano e pareceria um ataque à própria conta, e no CI o runner tem
desempenho variável demais para os limites.

O `scripts/load.js` confere o Supabase local, faz o build, sobe o `next start` na porta 3100, roda o
k6 e derruba o servidor. Opções: `npm run test:load -- --help`. O relatório HTML de cada perfil fica
em `test-results/load/<perfil>.html`.

## 1. Checagens de saúde (`tests/load/health.js`)

**Pergunta:** quantas requisições por segundo as checagens de saúde aguentam antes de degradar, e se
o desempenho piorou entre uma versão e outra. O `/health` é o alvo do smoke test do deploy, então
precisa responder rápido sob pressão.

```bash
npm run test:load                         # smoke: taxa baixa, linha de base
npm run test:load -- --perfil carga       # sobe até o uso esperado, mantém e desce
npm run test:load -- --perfil estresse    # rampa acima do limite medido
npm run test:load -- --painel             # painel ao vivo do k6 em localhost:5665
TAXA=150 npm run test:load -- --perfil carga   # troca a taxa do patamar, para explorar
LIMITE_P95=1 npm run test:load            # limite impossível: mostra o gate reprovando
```

**Como o teste é montado:**

- **Duas rotas**, para separar onde está o custo: `/api/health` (vida, sem I/O, mede só o Next.js) e
  `/health` (prontidão, consulta o banco e o Auth a cada chamada).
- **Taxa de chegada (modelo aberto):** os executores `*-arrival-rate` mantêm as requisições por
  segundo mesmo quando o app fica lento. No modelo fechado, cada usuário virtual espera a resposta
  anterior, a taxa cai justamente quando o app sofre (_coordinated omission_) e o teste esconde a
  lentidão.
- **Perfis na ordem da documentação do k6:** smoke, carga e estresse. Spike, soak e breakpoint ficam
  de fora: a rampa do estresse já mostra o ponto de quebra.
- **Thresholds** (código de saída 99 quando estouram), fixados depois do smoke, com folga sobre a
  linha de base: menos de 1% de falhas, checagens de status e corpo passando, p95 da vida abaixo de
  100 ms, p95 e p99 da prontidão abaixo de 300 ms e 1 s, e nenhuma iteração descartada. Os valores
  estão no próprio script.

**Medição de 08/12/2026** (AMD Ryzen 7 4800H, 16 threads, 14 GB, Supabase CLI local):

| Taxa por rota                          | Requisições | Falhas | p95 vida | p95 prontidão | p99 prontidão | Resultado           |
| :------------------------------------- | ----------: | -----: | -------: | ------------: | ------------: | :------------------ |
| smoke, 2 req/s                         |         121 |     0% |  9,33 ms |      20,03 ms |      75,22 ms | Passou              |
| carga, até 20 req/s                    |       5.698 |     0% |  4,81 ms |      10,82 ms |      13,31 ms | Passou              |
| exploração, 100 req/s                  |      31.498 |     0% |  4,05 ms |       8,93 ms |      11,23 ms | Passou              |
| exploração, 200 req/s                  |      62.998 |     0% |  5,68 ms |      15,00 ms |      58,61 ms | Passou              |
| exploração, 300 req/s                  |      77.115 | 11,43% |   1,31 s |        4,65 s |       59,99 s | Reprovou            |
| exploração, 600 req/s                  |     126.579 | 23,04% |   1,42 s |        7,78 s |       59,99 s | Reprovou            |
| estresse, rampa até 300 req/s em 2 min |      54.667 |  8,11% |   892 ms |        2,70 s |       45,24 s | Reprovou (esperado) |

**Leitura:** até 200 req/s por rota (400 req/s no total) as duas respondem em milissegundos, sem
falha. Entre 200 e 300 req/s a prontidão colapsa: a mediana continua baixa, mas a cauda vai a dezenas
de segundos e 11% de todas as requisições falham (503 ou o timeout de 60 s do k6). A 600 req/s, a
prontidão responde 200 em só 23% das chamadas, enquanto a vida, sem I/O, ainda responde em 96%. O
gargalo é a ida ao Supabase local a cada `/health`, não o Next.js.

Os números valem para esta máquina, com o Supabase no mesmo computador do app e do k6. Não valem para
a produção, onde o app é função serverless da Vercel (com _cold start_ e várias instâncias) e o banco
está em outro serviço.

## 2. Limite de requisições do `/api/status` (`tests/load/status-rate-limit.js`)

**Pergunta:** um IP só consegue fazer o app martelar o Supabase pelo `/api/status`? A rota é pública,
cada chamada dispara várias checagens, e o cache do CDN não segura quem varia a query string. Regra e
motivos: [convencoes-de-codigo.md](../arquitetura/convencoes-de-codigo.md#rotas-de-api-srcappapi-e-health).

**Comportamento esperado:** até 60 requisições por minuto do mesmo IP, `200`; a partir da 61ª, `429`
com `Retry-After` e `Cache-Control: no-store`, sem executar nenhuma checagem. Outro IP continua sendo
atendido.

| Nível   | Onde                                   | O que confere                                                                                                          |
| :------ | :------------------------------------- | :--------------------------------------------------------------------------------------------------------------------- |
| Unidade | `tests/unit/lib/rateLimit.test.js`     | Limite, `Retry-After`, janela deslizante, recusada não ocupa lugar, memória limitada, leitura do IP; e o `GET` da rota |
| Carga   | `tests/load/status-rate-limit.js` (k6) | No build local, ao vivo: a curva de `200` para e a de `429` começa                                                     |

```bash
npm run test:load -- --perfil limite            # 1 min, um IP fixo e IPs variados em paralelo
npm run test:load -- --perfil limite --painel   # o mesmo, com o painel ao vivo
```

O cenário `um_ip` manda tudo com o mesmo `x-forwarded-for`; o `muitos_ips`, um IP diferente por
requisição. Os thresholds exigem no máximo 60 aceitas do IP fixo, a maior parte do resto barrada,
todas as checagens passando (inclusive `Retry-After` e `no-store` em cada `429`) e nenhuma falha de
verdade (`429` conta como resposta esperada; erro é `5xx` ou falha de rede).

**Limites:**

- O contador fica na memória de cada instância. Na Vercel, cada instância conta separado e o contador
  zera quando ela reinicia; a proteção global seria um armazenamento compartilhado ou o firewall da
  Vercel.
- No local, o `next start` aceita o `x-forwarded-for` como o cliente mandou, e é isso que deixa o k6
  simular IPs. Na Vercel o header é sobrescrito com o IP real.
- O perfil precisa de um servidor recém-iniciado (o `npm run test:load` sobe um novo a cada
  execução): o contador de uma execução anterior deixaria o IP fixo já barrado.
