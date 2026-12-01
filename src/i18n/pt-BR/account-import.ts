/** Offer to copy the templates and customized bounds of this browser into the account (CA21). */
export const accountImport = {
  title: "Importar dados deste navegador?",
  doneTitle: "Importação concluída",
  summary: (items: string) => `Itens salvos neste navegador que ainda não estão na sua conta: ${items}.`,
  templates: { one: "template de CSV", many: "templates de CSV" },
  rules: { one: "faixa personalizada", many: "faixas personalizadas" },
  join: " e ",
  rulesNote:
    "A importação copia os itens para a conta, mantém a versão da conta quando houver conflito e não apaga nada deste navegador.",
  declineNote: "“Não importar” é uma recusa definitiva: não perguntaremos de novo para esta conta neste navegador.",
  accept: "Importar",
  retry: "Tentar de novo",
  importing: "Importando…",
  decline: "Não importar",
  done: "Fechar",
  imported: (items: string) => `Copiado para a sua conta: ${items}.`,
  accountVersionKept: "Nos demais itens, a versão que já estava na conta foi mantida.",
  importedAfterFailure:
    "A importação terminou: os itens oferecidos estão na sua conta, e os dados deste navegador continuam intactos.",
  nothingCopied: "Nada precisou ser copiado: sua conta já tinha esses itens, e a versão dela foi mantida.",
  failures: {
    generic:
      "Não foi possível concluir a importação. Parte dos itens pode já ter sido copiada; os dados deste navegador continuam intactos. Tente de novo.",
    unauthenticated: "Sua sessão terminou. Entre de novo para importar. Os dados deste navegador continuam intactos.",
  },
} as const;
