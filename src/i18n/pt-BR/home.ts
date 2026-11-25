export const home = {
  badge: "Manual de Adubação e Calagem para o Estado do Paraná (2019)",
  title: "Interprete a análise química do solo e simule as correções",
  subtitle:
    "A partir do laudo laboratorial, o SimSolo interpreta o solo, calcula a correção com calcário, gesso, fósforo e potássio e interpreta o solo estimado após a correção. Doses sempre por hectare.",
  steps: {
    title: "Como funciona",
    items: [
      {
        title: "Informe o laudo",
        description: "Digite os resultados da análise química e o teor de argila. Cada campo mostra a unidade esperada.",
      },
      {
        title: "Veja a interpretação",
        description: "SB, CTC, V% e m% calculados e a classe de cada atributo, com a memória de cálculo de cada número.",
      },
      {
        title: "Confira a correção",
        description: "Doses por hectare e o comparativo do solo antes e depois da correção.",
      },
    ],
  },
  actions: {
    analysis: {
      title: "Interpretar análise completa",
      description:
        "Preencha os dados do laudo e receba SB, CTC efetiva e potencial, V%, m%, a classificação de cada atributo e o comparativo antes/depois da correção.",
      cta: "Começar interpretação",
    },
    simulations: {
      title: "Simulações",
      description:
        "Cálculos isolados de fósforo, potássio, calcário e gesso, com entrada reduzida e comparação entre múltiplos produtos lado a lado.",
      cta: "Abrir simulações",
    },
    references: {
      title: "Referências e limitações",
      description:
        "Tabelas de interpretação (com limites personalizáveis), regras de cálculo, parâmetros, produtos e fontes bibliográficas.",
      cta: "Ver referências",
    },
  },
} as const;
