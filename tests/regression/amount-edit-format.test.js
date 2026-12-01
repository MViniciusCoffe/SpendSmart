import { formatAmountInput, parseAmount } from "../../src/lib/utils/format"

// Regressão: ao editar uma transação, o campo Valor mostrava "250" para R$ 250,00 e "89,9" para
// R$ 89,90 (achado no teste de aceitação dos use cases em 2026-11-29). A página montava o texto com
// String(amount).replace(".", ","), e o banco devolve numeric(12,2) como número, sem os zeros.
describe("Regressão: valor da transação no formulário de edição", () => {
  it.each([
    [250, "250,00"],
    [89.9, "89,90"],
    [3500.5, "3.500,50"],
    [0.01, "0,01"],
    ["1234.56", "1.234,56"]
  ])("%p aparece como %p", (valor, texto) => {
    expect(formatAmountInput(valor)).toBe(texto)
  })

  it.each([250, 89.9, 3500.5, 1234567.89])(
    "%p volta ao mesmo número quando o formulário salva sem mudar o campo",
    valor => {
      expect(parseAmount(formatAmountInput(valor))).toBe(valor)
    }
  )

  it.each([null, undefined, "", "abc"])("%p vira campo vazio", valor => {
    expect(formatAmountInput(valor)).toBe("")
  })
})
