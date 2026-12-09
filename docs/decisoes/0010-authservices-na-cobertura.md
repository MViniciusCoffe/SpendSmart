# 10. Nenhum arquivo de `services/` sai da cobertura

**Decisão.** Nenhum arquivo de `src/services/` é excluído de `collectCoverageFrom`. Código que chama
rede ou o Supabase ganha teste com mock, não exclusão.

**Por que.** A primeira versão desta decisão excluía o `authServices.js`, com o argumento de que ele
chama `fetch` e não há servidor num teste de unidade. O `fetch` é mockável como o cliente Supabase.
Excluir resolvia o número, não o problema, e deixava sem teste justamente uma chamada de rede.

Excluir também esconde: arquivo fora do LCOV some do relatório do Jest, e o Sonar não mostra a
lacuna.

**Alternativa rejeitada.** Excluir e aceitar o número.

**Reavaliar quando.** Surgir código em `services/` que só faz sentido contra um banco de verdade
(algo que um mock não representa). Aí a resposta é medir a integração também, não excluir o arquivo.
