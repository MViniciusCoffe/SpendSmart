# 3. `npm test` não sobe Docker

**Decisão.** `npm test` roda só `tests/unit`. Cada nível que precisa de infraestrutura tem script
próprio ([entrada 23](0023-testes-por-escopo.md)).

**Por que.** Se o teste padrão depender de um container, quem acabou de clonar não roda um teste sem
instalar o Docker; o CI precisa subir containers em todo job; e um teste de integração quebrado
derruba também a unidade, que não tem relação com ele. No CI, o Supabase local sobe só no job que
precisa dele.

**Alternativa rejeitada.** Um único `npm test` que sobe o banco.

**Reavaliar quando.** A integração passar a ser rápida e obrigatória para todo commit.
