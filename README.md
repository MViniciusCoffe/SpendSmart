# SpendSmart

Aplicação web pessoal de controle financeiro: receitas, despesas, categorias, saldo e dashboard.
Começou na disciplina de Testes de Software do BSI da UFRN (2026); o que foi entregue para ela está em
[`docs/disciplina/`](docs/disciplina/README.md).

[![Testes](https://github.com/MViniciusCoffe/SpendSmart/actions/workflows/test.yml/badge.svg)](https://github.com/MViniciusCoffe/SpendSmart/actions/workflows/test.yml)
[![Lint](https://github.com/MViniciusCoffe/SpendSmart/actions/workflows/lint.yml/badge.svg)](https://github.com/MViniciusCoffe/SpendSmart/actions/workflows/lint.yml)
[![SonarQube](https://github.com/MViniciusCoffe/SpendSmart/actions/workflows/sonar.yml/badge.svg)](https://github.com/MViniciusCoffe/SpendSmart/actions/workflows/sonar.yml)
[![Deploy de produção](https://github.com/MViniciusCoffe/SpendSmart/actions/workflows/deploy.yml/badge.svg)](https://github.com/MViniciusCoffe/SpendSmart/actions/workflows/deploy.yml)

- **Produção:** <https://spend-smart-lilac.vercel.app/> (prontidão em
  [`/health`](https://spend-smart-lilac.vercel.app/health))
- **Defeitos conhecidos:** [issues abertas com a label `bug`](https://github.com/MViniciusCoffe/SpendSmart/issues?q=is%3Aissue%20is%3Aopen%20label%3Abug)
- **O que mudou em cada versão:** [`CHANGELOG.md`](CHANGELOG.md)

## Como é feito

Monolito Next.js (App Router) na Vercel, com Supabase Auth para as contas e PostgreSQL com Row Level
Security para os dados. As páginas falam direto com o Supabase, e o isolamento entre contas é
garantido pelo banco. Detalhes em [arquitetura](docs/arquitetura/arquitetura.md).

## Rodar localmente

Com Node.js, Docker e Supabase CLI instalados:

```bash
npm install
supabase start                    # Postgres + Auth + RLS + Studio locais
cp .env.local.example .env.local  # preencha com a saída de `npm run infra:status`
npm run dev                       # http://localhost:3000
```

Testes, problemas comuns e o resto: [como rodar](docs/desenvolvimento/como-rodar.md).

## Documentação

Cada assunto tem um único documento: [`docs/`](docs/README.md). Antes de contribuir, leia as
[convenções de código](docs/arquitetura/convencoes-de-codigo.md) (regras que não se negociam e
padrão de commit). Vulnerabilidades: [`SECURITY.md`](SECURITY.md).

## Equipe

| Membro                           | Papel                   | GitHub                                                   |
| :------------------------------- | :---------------------- | :------------------------------------------------------- |
| José Samuel Silva Lima           | Gerente / Testador (QA) | [@Jose-Samuel-Lima](https://github.com/Jose-Samuel-Lima) |
| Marcus Vinícius de Souza Azevedo | Desenvolvedor principal | [@MViniciusCoffe](https://github.com/MViniciusCoffe)     |
