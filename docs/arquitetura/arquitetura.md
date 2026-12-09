# Arquitetura

O SpendSmart é um monolito Next.js (App Router) publicado na Vercel, com Supabase Auth para as contas
e Supabase PostgreSQL com Row Level Security para os dados. Não há servidor HTTP próprio nem backend
separado.

```text
Navegador ──► Next.js na Vercel (páginas, /health, /api/*)
   │
   └────────► Supabase: Auth + PostgreSQL com RLS
```

As páginas rodam no navegador e falam **direto** com o Supabase, pelos services, com a sessão do
usuário. O isolamento entre contas é garantido no banco (RLS), e não por uma API intermediária. As
poucas rotas do servidor são públicas e só leem estado (saúde e status).

## 1. Estrutura de `src/`

```text
src/
  app/            páginas (App Router): dashboard, transactions, categories, settings, login,
                  register, about, contact, status
    api/          rotas públicas: health (vida) e status
    health/       /health: prontidão (banco + Auth), alvo do smoke test do deploy
  components/     ui/ (design system), forms/, feedback/ (Toast, ConfirmDialog), layout/ (Header,
                  Footer, AuthShell), withAuth.js (guarda das páginas privadas)
  contexts/       AuthContext (fonte única da sessão) e ToastContext
  services/       regra de negócio: validação, chamadas ao Supabase, DTO e mensagem de erro
    utils/        baseService (sessão e erros), mappers, validators, logger
  lib/            supabase.js (cliente único), utils/format.js (moeda, data, valor), config/,
                  security/ (CSP, rate limit), health/ (checagens do /health e do /api/status)
  proxy.js        CSP com nonce por requisição (o antigo middleware do Next.js)
  styles/         globals.css e design-tokens.css (única fonte de variáveis CSS)
supabase/         config.toml do Supabase local e migrations/ (schema do banco)
tests/            unit/, integration/, regression/, e2e/, acceptance/, load/, helpers/
scripts/          dev.js, db-migrations.js, demo.js, load.js, check-agents.js
infra/            compose.yaml do Postgres puro
```

Não existe `backend/`, `frontend/` nem `pages/`: o código da aplicação vive em `src/`. O papel de cada
camada e as regras de código: [convencoes-de-codigo.md](convencoes-de-codigo.md). O banco:
[banco-de-dados.md](banco-de-dados.md).

## 2. Decisão

Avaliadas em 2026-09, quando o projeto precisava de autenticação e autorização confiáveis sem operar
um backend:

| Opção                                 | Situação    | Por quê                                                                                                                      |
| :------------------------------------ | :---------- | :--------------------------------------------------------------------------------------------------------------------------- |
| **A. Next.js + Supabase direto**      | **Adotada** | Um deploy só; Auth pronto; isolamento no banco pelo RLS; nada a mais para hospedar e monitorar                               |
| B. Next.js + Route Handlers para tudo | Descartada  | Uma camada de API a manter sem ganho enquanto as regras cabem nos services e no banco                                        |
| C. Backend separado                   | Descartada  | Dois deploys, CORS e um segundo lugar para validar sessão; só se justifica com outros clientes, jobs ou integrações privadas |

O que a Opção A exige, e como o projeto atende:

- **Regras de negócio organizadas** numa camada de services, não espalhadas pelas páginas.
- **Nenhuma chave privilegiada no navegador nem na aplicação.** O que precisa de privilégio (criar o
  perfil no cadastro, excluir a conta) é uma função `SECURITY DEFINER` no banco, chamada com a sessão
  do usuário. A `SUPABASE_SERVICE_ROLE_KEY` não existe na Vercel.
- **RLS testado com mais de um usuário**, contra o Supabase real.

## 3. Ponto em aberto: sessão no servidor

A sessão vive no `localStorage` do navegador, e as páginas privadas são protegidas só no cliente
(`withAuth`). Hoje isso basta: nenhuma página busca dado no servidor, os dados carregam no navegador e
o RLS os protege. Quando a primeira página buscar dado no servidor, a mudança é usar o cliente
Supabase com cookies (`@supabase/ssr`) e checar a sessão no `src/proxy.js`, sem trocar de opção.
