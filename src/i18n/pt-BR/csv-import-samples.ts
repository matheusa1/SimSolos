export const samples = {
  title: "Amostras",
  defaultName: "Amostra {n}",
  status: { incomplete: "Incompleta", error: "Com erro" },
  calculated: "calculado",
  calculatedHint: "Valor calculado a partir de outros campos",
  groupLabel: "Amostras importadas",
  previous: "Anterior",
  next: "Próxima",
  position: "Amostra {current} de {total}",
  replaceConfirm: {
    title: "Substituir a amostragem atual?",
    description:
      "A amostragem atual será substituída pelas amostras do novo arquivo. Esta ação não pode ser desfeita.",
    replace: "Substituir",
    cancel: "Cancelar",
  },
  discard: "Descartar amostragem",
  discarded: "Amostragem descartada",
  average: {
    label: "Média das amostras",
    description: "Calcula a média das amostras válidas e interpreta o resultado.",
    badge: "Média ativa",
    summary: "Média de {used} de {total} amostras",
    ignored: "{count} amostras ignoradas por pendência ou erro",
    ignoredOne: "1 amostra ignorada por pendência ou erro",
    unavailable: "Não há amostras válidas para calcular a média.",
    formNotice: "Valores médios das amostras: desligue a média ou escolha uma amostra para editar.",
    activated: "Média das amostras ativada: {used} de {total} amostras",
    deactivated: "Média das amostras desativada",
    /** Sample identification saved in the history for the average (CA10). */
    historyLabel: "Média das amostras",
  },
} as const;
