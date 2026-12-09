# 17. Todo `jest.mock` usa factory, e o falso nasce dentro dela

**Decisão.** Não existe `jest.mock("caminho")` sem segundo argumento em `tests/`, e a factory não
referencia variável declarada no arquivo de teste:

```js
jest.mock("@/lib/supabase", () => ({
  supabase: { from: jest.fn(), auth: { getSession: jest.fn() } }
}))

import { supabase } from "@/lib/supabase"
```

**Por que.** Duas razões, ambas reproduzidas.

1. **Sem factory, o módulo real executa.** O `src/lib/supabase.js` chama `createClient` no import.
   Para gerar o falso automático o Jest precisa executar o módulo, e a suíte morre com
   `supabaseUrl is required` antes da primeira asserção.
2. **A factory sobe para o topo do arquivo.** O `babel-plugin-jest-hoist` move o `jest.mock` para
   acima dos imports e declarações. Se a factory ler uma `const` do arquivo, ela ainda não existe:
   `ReferenceError: Cannot access '...' before initialization`.

Depois do import, o teste reconfigura o falso com `.mockResolvedValue()`. O prefixo `mock` no nome da
variável é convenção de leitura, não exigência: o que evita o erro é não referenciar variável
externa.

**Alternativa rejeitada.** As duas formas acima, ambas tentadas.

**Reavaliar quando.** O projeto trocar de runner de testes. Enquanto for o Jest com `babel-jest`, o
hoisting é comportamento da ferramenta, e a regra vale.
