export const reopen = {
  eyebrow: "Análise aberta do histórico",
  interpretedAt: "Interpretada em",
  backToHistory: "Voltar ao histórico",
  /** The references screen shows the bounds in effect now, not the ones saved with the analysis (CA14). */
  customizedRules: {
    text: "Resultado recalculado com os valores personalizados salvos nesta análise em: {attributes}.",
    link: "Ver as faixas atuais na tela de referências",
  },
  warning: {
    recalculated:
      "As regras do sistema foram atualizadas desde a última interpretação. O resultado foi recalculado com as regras atuais e pode diferir do original.",
    needsReview:
      "As regras do sistema foram atualizadas desde a última interpretação e os dados salvos não puderam ser recalculados. Revise os campos indicados e interprete novamente.",
  },
  notFound: {
    title: "Análise não encontrada",
    text: "Não há uma análise disponível neste endereço. Confira o histórico ou faça uma nova interpretação.",
    history: "Ver histórico",
    interpret: "Fazer uma interpretação",
  },
  invite: {
    title: "Entre para abrir análises do histórico",
    text: "O histórico está disponível para quem tem conta. Sem conta, você continua interpretando análises normalmente.",
    interpret: "Interpretar sem conta",
  },
  /** A sampling missing, someone else's or unreadable: the same notice for all (CA08, CA09). */
  samplingUnavailable: {
    title: "Não foi possível abrir a amostragem",
    text: "A amostragem não foi encontrada ou o histórico está indisponível no momento. Confira o histórico e tente novamente. Você ainda pode importar um CSV ou preencher o laudo abaixo.",
  },
  samplingReplace: "A amostragem atual será substituída pela amostragem aberta do histórico.",
  unavailable: {
    title: "Não foi possível abrir a análise agora",
    text: "O histórico está indisponível no momento. Tente novamente em instantes. Você ainda pode preencher o laudo abaixo e interpretar.",
  },
} as const;
