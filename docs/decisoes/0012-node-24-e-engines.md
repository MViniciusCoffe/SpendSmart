# 12. Node 24 no CI, e `engines` no `package.json`

**Decisão.** Todos os workflows usam `node-version: 24`, e o `package.json` declara
`engines.node`.

**Por que.** Sem `engines`, cada ambiente escolhe a própria versão: o `setup-node`, a máquina de
desenvolvimento e a Vercel. Em 2026-11 o CI rodava em Node 20, fora da faixa de boa parte das
dependências, inclusive o `@supabase/supabase-js`, que vai para produção. O `npm ci` emitia dezenas
de avisos `EBADENGINE` e completava assim mesmo, então nada apontava a causa.

`engines` documenta o mínimo, faz o npm avisar quem instala fora da faixa e é o que a Vercel
respeita. O piso não é escolhido: é o da dependência mais exigente (na época, o Babel 8).

**Alternativa rejeitada.** Node 22, mais perto do fim de vida e sem vantagem. Também: confiar no
`setup-node` de cada workflow, que é o que permitia a divergência.

**Reavaliar quando.** Uma dependência subir o piso. Aí mudam juntos o `engines` e o `node-version`
de todos os workflows.
