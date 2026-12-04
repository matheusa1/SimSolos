import { describe, expect, it } from "vitest";
import { ptBR } from "@/i18n/pt-BR";
import { importedMessage, importFailureMessage, offerSummary } from "./offer-messages";
import { template } from "./testing/fixtures";

describe("offerSummary", () => {
  it.each([
    [1, [], "1 template de CSV"],
    [2, ["calcium"], "2 templates de CSV e 1 faixa personalizada"],
    [0, ["calcium", "potassium"], "2 faixas personalizadas"],
  ])("CA21: says how many items (%i templates, rules %j)", (templates, rules, items) => {
    const data = {
      templates: Array.from({ length: templates }, (_, index) => template(`T${index}`)),
      overrides: Object.fromEntries(rules.map((rule) => [rule, [1]])),
    };
    expect(offerSummary(data)).toBe(ptBR.accountImport.summary(items));
  });
});

describe("importedMessage", () => {
  const offered = { templates: [template("Lab")], overrides: { calcium: [1] } };

  it("says what was copied", () => {
    expect(importedMessage(offered, { templates: 1, rules: 1 })).toBe(ptBR.accountImport.imported("1 template de CSV e 1 faixa personalizada"));
  });

  it("says the account version was kept for what was not copied", () => {
    const expected = `${ptBR.accountImport.imported("1 faixa personalizada")} ${ptBR.accountImport.accountVersionKept}`;
    expect(importedMessage(offered, { templates: 0, rules: 1 })).toBe(expected);
  });

  it("after a failure, claims nothing about what was kept when the counts fall short", () => {
    expect(importedMessage(offered, { templates: 0, rules: 1 }, true)).toBe(ptBR.accountImport.importedAfterFailure);
    expect(importedMessage(offered, { templates: 0, rules: 0 }, true)).toBe(ptBR.accountImport.importedAfterFailure);
  });

  it("after a failure, still reports the counts when they cover everything offered", () => {
    expect(importedMessage(offered, { templates: 1, rules: 1 }, true)).toBe(ptBR.accountImport.imported("1 template de CSV e 1 faixa personalizada"));
  });

  it("says when nothing had to be copied", () => {
    expect(importedMessage(offered, { templates: 0, rules: 0 })).toBe(ptBR.accountImport.nothingCopied);
  });
});

describe("importFailureMessage", () => {
  it.each([
    ["unauthenticated", ptBR.accountImport.failures.unauthenticated],
    ["unavailable", ptBR.accountImport.failures.generic],
    ["invalid", ptBR.accountImport.failures.generic],
    ["notFound", ptBR.accountImport.failures.generic],
  ] as const)("explains a %s failure", (reason, message) => {
    expect(importFailureMessage(reason)).toBe(message);
  });
});
