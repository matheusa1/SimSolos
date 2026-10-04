export const analysis = {
  results: {
    title: "Resultados",
    description:
      "Calculados a partir dos valores informados, com precisão interna preservada; o arredondamento é aplicado somente na apresentação.",
    placeholder: "Os resultados aparecem aqui após a interpretação.",
    emptyValue: "—",
    percentValue: "{value}%",
    indicators: {
      title: "Indicadores derivados",
    },
    classification: {
      title: "Classificação por atributo",
      description:
        "Valor informado, unidade e classe de interpretação. A classe é indicada por rótulo textual, não apenas por cor.",
      searchLabel: "Buscar atributo",
      searchPlaceholder: "Ex.: fósforo",
      searchHint: "Filtro aplicado sobre a tabela de resultados.",
      empty: "Nenhum atributo encontrado",
      clayBand: "Faixa de argila informada: {band}",
      columns: {
        attribute: "Atributo",
        value: "Valor",
        unit: "Unidade",
        class: "Classe",
      },
    },
    outOfTarget: {
      title: "Atributos abaixo ou fora da meta",
      description:
        "Consequência da classificação e da meta de V% informada, não uma avaliação independente do contexto da propriedade.",
      empty: "Nenhum atributo abaixo ou fora da meta.",
      belowTargetTitle: "Saturação por bases",
      belowTargetText: "{value}% — meta {target}%",
      attentionClassText: "{value} — classe {class}",
    },
    correction: {
      title: "Correção simulada",
      description: "Doses por hectare para elevar V% à meta e P e K às metas de referência.",
      noNeed: "Sem necessidade",
      doseLabel: "Dose",
      productLabel: "Produto",
      defaultTargetNote: "(meta padrão da faixa de argila)",
      lime: {
        title: "Calcário",
        prnt: "PRNT",
        cao: "CaO",
        mgo: "MgO",
      },
      phosphorus: {
        title: "Fósforo",
        oxide: "P₂O₅",
        efficiency: "Eficiência",
        target: "Meta de P",
      },
      potassium: {
        title: "Potássio",
        oxide: "K₂O",
        efficiency: "Eficiência",
        target: "Meta de K",
      },
    },
    comparison: {
      title: "Comparativo antes / depois da correção",
      description:
        "Cenário calculado a partir da dose recomendada e da composição do produto. Não é a previsão de um laudo laboratorial futuro.",
      columns: {
        attribute: "Atributo",
        before: "Valor original",
        beforeClass: "Interpretação original",
        after: "Valor estimado",
        afterClass: "Interpretação estimada",
      },
    },
    chart: {
      title: "Gráficos comparativos",
      description: "Condição original e cenário estimado após a correção, por indicador.",
      before: "Antes da correção",
      after: "Depois da correção (estimado)",
      summary: "{indicator}: antes da correção {before}; depois da correção (estimado) {after}.",
      tableReference: "Os mesmos valores estão na tabela comparativa antes / depois da correção.",
    },
  },
} as const;
