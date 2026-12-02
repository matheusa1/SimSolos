/** Templates and customized bounds kept in the account (CA19, CA20, CA23). */
export const accountData = {
  failures: {
    unavailable: "Não foi possível salvar na sua conta agora. Nada foi alterado; tente de novo em instantes.",
    unauthenticated: "Sua sessão terminou. Entre de novo para salvar na sua conta.",
    invalid: "Não foi possível salvar: confira os dados e tente de novo.",
    notFound: "Este item não existe mais na sua conta. A lista foi atualizada.",
    notReady: "Seus dados da conta ainda estão carregando. Tente de novo em instantes.",
  },
  /** Removing a template; the general `failures` speak of saving. */
  removeFailures: {
    unavailable: "Não foi possível excluir na sua conta agora. Nada foi alterado; tente de novo em instantes.",
    unauthenticated: "Sua sessão terminou. Entre de novo para alterar sua conta.",
    invalid: "Não foi possível excluir este template. Tente de novo.",
    notFound: "Este template não existe mais na sua conta. A lista foi atualizada.",
    notReady: "Os templates ainda estão carregando. Tente de novo em instantes.",
  },
  /** Neutral on purpose: also shown while it is still unknown whether there is an account. */
  templatesLoading: "Carregando os templates salvos…",
  overridesLoading: "Carregando as faixas personalizadas…",
  saving: "Salvando…",
  restoredAll: "Faixas padrão restauradas.",
  templatesUnavailable:
    "Não foi possível carregar os templates da sua conta agora. Você ainda pode mapear as colunas manualmente.",
  overridesUnavailable:
    "Não foi possível carregar as faixas personalizadas da sua conta agora. A tabela mostra os valores padrão.",
  sessionUnverified: "Não foi possível verificar sua sessão. Estes são os dados deste navegador; alterações ficam salvas só aqui.",
  interpretationWithUnverifiedSession:
    "Não foi possível verificar sua sessão. Esta interpretação usou as faixas deste navegador e não foi salva no histórico.",
  interpretationWithoutAccountOverrides:
    "Não foi possível carregar as faixas personalizadas da sua conta. Esta interpretação usou as faixas padrão e não foi salva no histórico.",
} as const;
