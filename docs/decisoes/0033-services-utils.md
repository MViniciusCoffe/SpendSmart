# 33. Utilitários compartilhados em `src/services/utils/`

**Decisão.** Os auxiliares dos services (sessão e erros, logger, mappers, validadores) ficam em
`src/services/utils/`. Na raiz de `src/services/` ficam só os services de domínio.

**Por que.** Soltos em `services/`, os auxiliares se misturavam aos services de domínio, e não dava
para saber pelo nome da pasta o que é regra de negócio e o que é utilitário.

**Alternativa rejeitada.** Tudo na raiz de `services/`: funciona, mas confunde responsabilidades.

**Reavaliar quando.** `utils/` crescer a ponto de pedir divisão por assunto.
