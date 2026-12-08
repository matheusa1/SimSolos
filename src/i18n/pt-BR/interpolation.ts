export const interpolation = {
  open: "Ver interpolação",
  openDisabledFewPositions: "Posicione ao menos {min} amostras no mapa para ver a interpolação.",
  title: "Interpolação das amostras",
  description: "Estimativa do nível de cada elemento na propriedade, a partir das amostras posicionadas.",
  elementLabel: "Elemento",
  noValue: "sem valor",
  noElements: "Nenhuma amostra posicionada tem valor numérico para os elementos com escala.",
  map: {
    label: "Mapa da interpolação de {element} na propriedade {property}",
    markerLabel: "Amostra {name}",
  },
  legend: {
    title: "Legenda de {element}",
    unit: "Unidade: {unit}",
    noUnit: "sem unidade (adimensional)",
  },
  warnings: {
    tooFewSamples: "São necessárias ao menos 3 amostras com valor de {element} para estimar a superfície. As amostras continuam no mapa.",
    noCells: "A propriedade é pequena demais para gerar a superfície de {element}. As amostras continuam no mapa.",
    constant: "Todas as amostras têm o mesmo valor de {element}; a superfície mostra um único nível.",
    noScale: "Ainda não há escala de cores para {element}. As amostras continuam no mapa.",
  },
} as const;
