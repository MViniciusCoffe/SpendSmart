# Arquitetura

O SpendSmart é um monolito Next.js (App Router) publicado na Vercel, com Supabase Auth para as contas
e Supabase PostgreSQL com Row Level Security para os dados. Não há servidor HTTP próprio nem backend
separado. Os diagramas seguem o [modelo C4](https://c4model.com): contexto e containers. Componentes
e código não têm diagrama, porque mudam a cada commit e o próprio `src/` já mostra.

## 1. Contexto

Quem usa o sistema e com quem ele conversa.

```mermaid
flowchart TB
  user(["<b>Pessoa usuária</b><br/>controla receitas, despesas<br/>e categorias"]):::person
  sys["<b>SpendSmart</b><br/>aplicação web de<br/>controle financeiro pessoal"]:::system
  supa["<b>Supabase</b><br/>Auth e PostgreSQL gerenciados"]:::external
  gha["<b>GitHub Actions</b><br/>testa, publica e confere<br/>a produção"]:::external

  user -- "usa pelo navegador<br/>(HTTPS)" --> sys
  sys -- "autentica e guarda os dados<br/>(HTTPS)" --> supa
  gha -- "publica e chama o /health<br/>depois do deploy" --> sys

  classDef person fill:#08427b,color:#fff,stroke:#052e56
  classDef system fill:#1168bd,color:#fff,stroke:#0b4884
  classDef external fill:#999,color:#fff,stroke:#6b6b6b
```

O deploy e o CI estão em [deploy.md](../desenvolvimento/deploy.md).

## 2. Containers

As peças que rodam separadas, e o que passa entre elas.

```mermaid
flowchart LR
  user(["<b>Pessoa usuária</b>"]):::person

  subgraph spendsmart ["SpendSmart"]
    direction TB
    edge["<b>Next.js na Vercel</b><br/>entrega as páginas com CSP,<br/>/health e /api/*"]:::container
    web["<b>Aplicação no navegador</b><br/>React (Next.js, App Router)<br/>telas, services, sessão"]:::container
    db[("<b>PostgreSQL</b><br/>schema, RLS e funções<br/>SECURITY DEFINER")]:::container
    edge -- "páginas e scripts<br/>(nonce da CSP)" --> web
    web -- "lê e grava com o JWT da sessão<br/>(supabase-js, REST)" --> db
  end

  auth["<b>Supabase Auth</b><br/>contas e sessões (JWT)"]:::external

  user -- "abre o site<br/>(HTTPS)" --> edge
  web -- "login e renovação<br/>da sessão (supabase-js)" --> auth

  classDef person fill:#08427b,color:#fff,stroke:#052e56
  classDef container fill:#438dd5,color:#fff,stroke:#2e6295
  classDef external fill:#999,color:#fff,stroke:#6b6b6b
  style spendsmart fill:none,stroke:#1168bd,stroke-dasharray:5 5
```

**O que o diagrama mostra de mais importante:** o navegador fala **direto** com o banco, sem API
intermediária. O navegador não é confiável, então a fronteira de segurança é o banco: o RLS só deixa
cada sessão ver e alterar as próprias linhas, e o que precisa de privilégio (criar o perfil, excluir a
conta) é uma função no banco, chamada com a sessão do usuário. As rotas da Vercel (`/health` e
`/api/*`) são públicas e só checam a saúde do banco e do Auth. Detalhes em
[banco-de-dados.md](banco-de-dados.md).

## 3. Onde fica cada coisa

```text
src/
  app/          páginas (App Router) e rotas do servidor: api/ e health/
  components/   design system (ui/), formulários, feedback, layout e a guarda das páginas privadas
  contexts/     sessão (AuthContext, fonte única) e toasts
  services/     regra de negócio: validação, chamadas ao Supabase, DTO e mensagem de erro
    utils/      sessão e erros, mappers, validadores, logger
  lib/          cliente Supabase único, formatação, segurança (CSP, rate limit), checagens de saúde
  proxy.js      CSP com nonce por requisição
  styles/       estilos globais e design-tokens.css (única fonte de variáveis CSS)
supabase/       config do Supabase local e migrations/ (schema do banco)
tests/          um diretório por nível (estratégia de testes)
scripts/        tooling do npm run
infra/          Postgres puro para apoio
```

Não existe `backend/`, `frontend/` nem `pages/`. As regras de cada camada:
[convencoes-de-codigo.md](convencoes-de-codigo.md).

## 4. Decisão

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

## 5. Ponto em aberto: sessão no servidor

A sessão vive no `localStorage` do navegador, e as páginas privadas são protegidas só no cliente
(`withAuth`). Hoje isso basta: nenhuma página busca dado no servidor, os dados carregam no navegador e
o RLS os protege. Quando a primeira página buscar dado no servidor, a mudança é usar o cliente
Supabase com cookies (`@supabase/ssr`) e checar a sessão no `src/proxy.js`, sem trocar de opção.
