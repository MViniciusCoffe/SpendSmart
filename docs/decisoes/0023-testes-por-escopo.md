# 23. Um script de teste por nível

**Decisão.** Um script por nível (`test`, `test:integration`, `test:integration:supabase`,
`test:regression`, `test:e2e`), e não um comando que roda tudo. A integração roda com `--runInBand`.

**Por que.** Cada nível precisa de uma infraestrutura (nenhuma, pg-mem, Supabase local, navegador),
e um nível quebrado não deve derrubar os outros. O `--runInBand` evita que dois arquivos de
integração disputem o mesmo banco.

**Alternativa rejeitada.** Um comando único, que obrigaria a subir o Supabase para rodar a unidade.

**Reavaliar quando.** Os níveis passarem a compartilhar a mesma infraestrutura.
