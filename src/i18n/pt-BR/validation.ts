export const validation = {
  required: "Campo obrigatório",
  notANumber: "Informe um número válido",
  mustBeGreaterThan: "Valor deve ser maior que {min}",
  mustBeAtLeast: "Valor deve ser maior ou igual a {min}",
  mustBeLessThan: "Valor deve ser menor que {max}",
  mustBeAtMost: "Valor deve ser menor ou igual a {max}",
  invalidOption: "Opção inválida",
  invalidInput: "Dados inválidos",
  clayBandRequired: "Selecione a faixa de argila",
  calciumMagnesiumTwoOfThree: "Informe ao menos dois entre cálcio, magnésio e cálcio + magnésio",
  calciumMagnesiumInconsistent:
    "Cálcio + magnésio informado ({informed}) difere de Ca + Mg ({computed}) acima da tolerância de {tolerance} cmolc/dm³",
  clayOutOfBand: "Teor de argila fora da faixa selecionada",
  textureSumExceeded: "Argila + areia + silte não pode passar de 100%",
  unknownProduct: "Produto desconhecido",
  productsRequired: "Selecione ao menos {min} produto",
  productsTooMany: "Selecione no máximo {max} produtos",
  productsDuplicated: "Produto repetido na lista",
  invalidInterpretationOverrides:
    "Valores personalizados da tabela de interpretação inválidos. Restaure os padrões na tela de referências.",
} as const;
