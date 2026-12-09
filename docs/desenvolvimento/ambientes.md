# Ambientes

Quais bancos e servidores existem, quais variáveis cada um usa e onde elas ficam.

## 1. Matriz

| Ambiente          | Banco                                       | Onde roda o Next.js                    | Variáveis                               |
| ----------------- | ------------------------------------------- | -------------------------------------- | --------------------------------------- |
| **Local**         | Supabase CLI (`supabase start`)             | `npm run dev`                          | `.env.local`                            |
| **CI**            | pg-mem e Supabase CLI efêmero no job        | runner do GitHub Actions               | nenhuma (o job gera as chaves locais)   |
| **Preview**       | Projeto Supabase `spsm-preview` (us-east-1) | Vercel, toda branch que não é a `main` | painel da Vercel, escopo **Preview**    |
| **Produção**      | Projeto Supabase `spsm-prod` (sa-east-1)    | Vercel, só pelo `deploy.yml`           | painel da Vercel, escopo **Production** |
| **Postgres puro** | PostgreSQL do `infra/compose.yaml`          | —                                      | nenhuma (credenciais fixas do compose)  |

Produção em São Paulo porque os services rodam no navegador e falam direto com o Supabase: a latência
que o usuário sente é usuário → banco, e os usuários estão no Brasil. As funções da Vercel (rotas de
`src/app/api/` e `/health`) ficam em `gru1` pelo mesmo motivo. A região vale para o projeto inteiro da
Vercel, então as Previews também rodam lá, longe do banco de Preview; aceitável para teste.

O repositório é público: qualquer branch gera uma Preview, que só enxerga o banco de Preview (dados de
teste). Produção: <https://spend-smart-lilac.vercel.app/>. Como o código chega lá: [deploy.md](deploy.md).

## 2. Variáveis

| Variável                               | Lida em                                               | Onde existe                               | Sensível?                  |
| -------------------------------------- | ----------------------------------------------------- | ----------------------------------------- | -------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`             | `src/lib/supabase.js`, rotas de API                   | `.env.local` e Vercel (os dois escopos)   | Não                        |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | `src/lib/supabase.js`, rotas de API                   | `.env.local` e Vercel (os dois escopos)   | Não (vai para o navegador) |
| `SUPABASE_SERVICE_ROLE_KEY`            | só os testes (`tests/helpers/`, `tests/e2e/support/`) | `.env.local` e job `rls` do CI            | **Sim**                    |
| `DATABASE_URL`                         | só `scripts/db-migrations.js`                         | `.env.<alvo>.remote`; **nunca na Vercel** | **Sim** (ignora o RLS)     |
| `TEST_DATABASE_URL`                    | `tests/integration/db.js`                             | só na linha de comando                    | Não (banco descartável)    |

- **Chave pública:** `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (o Supabase renomeou a antiga `anon`).
  No local, ela e a URL saem do `npm run infra:status`.
- **A aplicação não usa a chave secreta.** O perfil nasce do trigger de cadastro e a exclusão de conta
  é uma RPC do banco ([banco-de-dados.md](../arquitetura/banco-de-dados.md)). O `check-agents.js`
  recusa a `SUPABASE_SERVICE_ROLE_KEY` em `src/` e com prefixo `NEXT_PUBLIC_` (que a embutiria no
  bundle do navegador). Só os testes a usam, contra o Supabase local, para criar e apagar usuários.
- **`DATABASE_URL` fora da Vercel:** nenhum código da aplicação a lê, e ela é a senha de um banco que
  ignora o RLS.
- **`TEST_DATABASE_URL` apaga dados:** ver [como-rodar.md](como-rodar.md#4-executar-os-testes).

## 3. Arquivos

| Arquivo                  | Versionado | Lido por                                       |
| ------------------------ | ---------- | ---------------------------------------------- |
| `.env.local.example`     | sim        | — (modelo do `.env.local`)                     |
| `.env.local`             | não        | Next.js e Jest (`tests/setup.js`)              |
| `.env.remote.example`    | sim        | — (modelo dos `.remote`)                       |
| `.env.production.remote` | não        | `scripts/db-migrations.js --target production` |
| `.env.preview.remote`    | não        | `scripts/db-migrations.js --target preview`    |

- O `.gitignore` bloqueia `.env*` e libera só os `.example`.
- **Os `.remote` têm um nome que o Next.js não carrega** (ele só lê `.env`, `.env.local`, `.env.<modo>`
  e `.env.<modo>.local`): a aplicação nunca vê credenciais remotas.
- **Não existe `.env.development`.** O Next.js o carrega como fallback quando falta o `.env.local`, e
  ele já guardou credenciais de produção (#20). O `scripts/dev.js` recusa iniciar se ele existir.
- Um contribuidor só precisa do `.env.local`. Para dar acesso aos bancos remotos, convide a pessoa
  para a organização no Supabase em vez de enviar o arquivo: o acesso pode ser revogado sem rotacionar
  senha.

## 4. Configuração dos projetos Supabase remotos

O que precisa estar igual nos dois projetos, e o que quebra se não estiver:

| Configuração (painel)                                     | Valor                       | Por quê                                                                        |
| --------------------------------------------------------- | --------------------------- | ------------------------------------------------------------------------------ |
| Authentication → Email → **Confirm email**                | desligado                   | o cadastro exige sessão logo após o `signUp`; com confirmação ligada ele falha |
| Authentication → **Minimum password length**              | 6                           | igual ao `supabase/config.toml` e ao validador do front-end (#43)              |
| Authentication → URL Configuration → **Site URL**         | URL da Vercel do ambiente   | links de e-mail do Auth                                                        |
| Authentication → **Redirect URLs** (só Preview)           | curinga das URLs de Preview | cada Preview tem URL própria                                                   |
| Postgres                                                  | mesma versão major          | igual ao `major_version` do `supabase/config.toml`                             |
| Database → **Automatically expose new tables** (Produção) | desligado                   | os `GRANT`s vêm das migrations; tabela nova só é exposta de propósito          |

No plano gratuito, um projeto sem atividade por cerca de uma semana é pausado e some do DNS (o
pooler responde `tenant/user not found`): reative pelo painel.

## 5. Checklist ao criar ou recriar um ambiente

- [ ] Arquivo `.example` correspondente versionado, sem segredo
- [ ] Variáveis da §2 no escopo certo da Vercel
- [ ] Configurações da §4 replicadas no projeto Supabase
- [ ] `npm run migrations:list -- --target <alvo>` mostra todas as versões aplicadas
- [ ] RLS ativo e as políticas `*_owner_policy` presentes (`select * from pg_policies`)
- [ ] Isolamento entre dois usuários exercitado antes de qualquer uso real
- [ ] Nenhuma variável `NEXT_PUBLIC_` carregando segredo
